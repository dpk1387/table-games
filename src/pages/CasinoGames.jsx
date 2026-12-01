import { Key } from '@/lib/shortcut';
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { UNIFIED_TABLE_TIERS, BJ_TABLE_TIERS, ROULETTE_TABLE_TIERS, CRAPS_TABLE_TIERS, BACCARAT_TABLE_TIERS, UTH_TABLE_TIERS, TCP_TABLE_TIERS, PG_TABLE_TIERS, MS_TABLE_TIERS, SICBO_TABLE_TIERS, KENO_TABLE_TIERS, LIR_TABLE_TIERS, VP_TABLE_TIERS, GAME_DISPLAY_NAMES, summarizeGameStats } from '@/lib/casino/tiers';
import { ROULETTE_NUMBERS, AMERICAN_ROULETTE_NUMBERS, TRIPLE_ZERO_ROULETTE_NUMBERS, NO_ZERO_ROULETTE_NUMBERS, RED_NUMBERS, isRedNumber, rouletteWinAmount, getStraightNum, getVertSplitNums, getHorizSplitNums, getCornerNums, getStreetNums, getSixLineNums } from '@/lib/casino/roulette';
import { parseBetInput, gcd, lcm, adjustBetToConstraints, sideBetCap } from '@/lib/casino/bets';
import { SUIT_SYMBOL, getBjCutCard, getHiLoCountValue, create4DeckShoe, createSpanish21Shoe, getHiLoCardValue, create6DeckShoe, create8DeckShoe, create1DeckShoe, cardValue, calculateHandTotal, canSplitCards, CardView } from '@/lib/casino/cards';
import { evaluateCaribbeanStud, getCaribbeanPaytable, formatCaribbeanPay, CARIBBEAN_RAISE_ROWS, isCaribbeanDealerQualified } from '@/lib/casino/caribbeanstud';
import { evaluateCrazy4, best4CardHand, getCrazy4MaxPlayMultiplier, getCrazy4SuperBonusPaytable, getCrazy4QueensUpPaytable, getCrazy4DiamondzPaytable, CRAZY4_HAND_ROWS, CRAZY4_DIAMONDZ_ROWS } from '@/lib/casino/crazy4poker';
import { getSuperMatchPays } from '@/lib/casino/blackjackswitch';
import { evaluateHighCardFlush, evaluateFlushHand, getHcfMaxRaise, HCF_FLUSH_BONUS_ROWS, HCF_STRAIGHT_FLUSH_ROWS, getHcfQualifyLabel } from '@/lib/casino/highcardflush';
import { evaluateCasinoWar, warRankValue } from '@/lib/casino/casinowar';
import {
  createDjWildShoe,
  evaluateDjWild,
  evaluateDjWildHand,
  DJ_HAND_ROWS,
  getDjWildBlindPaytable,
  getDjWildTripsPay,
  getDjWildBadBeatPay,
} from '@/lib/casino/djwild';
import { evaluate7CardPokerHand, evaluate3CardPokerHand, isDealerQualifies3CP, evaluate3CardPairPlus, evaluate3CardSixCardBonus, evaluateMississippiStudHand, evaluateMsThreeCardBonus, evaluateLirThreeCardBonus, evaluateLetItRideHand, getVpPaytableRows, getVpPayoutCoins, evaluateStandardVideoPokerHand, evaluateVideoPokerHand } from '@/lib/casino/poker';
import { createPaiGowDeck, getPaiGowRankVal, formatPaiGowRankLabel, getPaiGowStraightOrder, scorePaiGowTie, evalStandardPaiGow5CardNoWild, evaluatePaiGow5CardHand, evaluatePaiGow2CardHand, isValidPaiGowSplit, getAllPaiGowSplits, evaluatePaiGow7CardBest5, evaluatePaiGowAceHighSideBet, evaluatePaiGow7CardFortuneBonus, computePaiGowHouseWay } from '@/lib/casino/paigow';
import {
  baccaratCardValue,
  baccaratHandTotal,
  BACCARAT_SIDE_BET_KEYS,
  BACCARAT_SIDE_BET_LABELS,
  getBaccaratSideBetMax,
  createEmptyBaccaratSideBets,
  createEmptyBaccaratInputTexts,
  sumBaccaratSideBets,
  evaluateBaccaratRound,
} from '@/lib/casino/baccarat';
import { evaluateMatchTheDealer, evaluateSpanish21Bonus, evaluatePerfectPairs, is3CardStraight, evaluate21Plus3, evaluate777, evaluateBuster, evaluateLuckyLucky, evaluatePotOfGold, evaluateTriLux, getBjSideBetMax, BJ_SIDE_BET_DEFINITIONS } from '@/lib/casino/blackjack';
import { SICBO_PIP_POSITIONS, SicBoDie, SICBO_TWO_DICE_COMBOS, SICBO_TOTAL_ODDS, evaluateSicBoBetOutcome } from '@/lib/casino/sicbo';
import { KENO_PAYOUTS_FAIR, KENO_PAYOUTS_UNFAIR, pickRandomKenoNumbers, draw20KenoNumbers, evaluateKenoOutcome } from '@/lib/casino/keno';
import { CRAPS_BET_NAMES } from '@/lib/casino/craps';
import { ArrowLeft, Coins, Sparkles, Home, Play, X, Trash2, Info, HelpCircle, Layers, Plus, Edit2, Check, AlertTriangle, Trophy, TrendingDown, TrendingUp, Users, UserCheck, Crown, RotateCcw, UserPlus } from 'lucide-react';


// ==========================================
// SESSION MANAGEMENT HELPERS
// ==========================================
import { formatBetAmount, formatStakeRange } from '@/lib/money';
import { getCasinoSessions as loadSavedSessions, CASINO_SESSIONS_STORAGE_KEY as SESSIONS_STORAGE_KEY, CASINO_ACTIVE_SESSION_KEY as ACTIVE_SESSION_KEY, DEFAULT_STARTING_BANKROLL, persistCasinoSessions, deleteCasinoSession as deleteStoredCasinoSession, GAME_KEYS, createEmptyGameStats, normalizeGameStats, addGameStatDelta, normalizeChipHistory, formatBankroll, parseBankrollInput, appendGameHistory } from '@/lib/casinoSessionStore';
import ChipsHistoryChart from '@/components/casino/ChipsHistoryChart';
import ChallengesPanel from '@/components/casino/ChallengesPanel';
import {
  CHALLENGE_MAX_BET,
  CHALLENGE_MIN_BET,
  CHALLENGE_UNIT,
  loadChallengeState,
  resetChallengeGame,
  saveChallengeState,
  recordBlackjackRound,
  recordRouletteSpin,
  recordBaccaratRound,
  recordSicBoRoll,
  recordKenoTicket,
  recordCasinoWarHand,
  recordVideoPokerHand,
  recordUthHand,
  recordCrapsPointRoll,
  recordCrapsComboRoll,
  recordFreeBetRound,
  recordSpanish21Round,
  recordSwitchRound,
  recordDdmRound,
  noteChallengeStart,
  syncChallengeMeta,
} from '@/lib/casino/challenges';
import BustedSessionModal from '@/components/casino/BustedSessionModal';
import BlackjackGame from './games/BlackjackGame';
import FreeBetBlackjackGame from './games/FreeBetBlackjackGame';
import Spanish21Game from './games/Spanish21Game';
import RouletteGame from './games/RouletteGame';
import BaccaratGame from './games/BaccaratGame';
import CrapsGame from './games/CrapsGame';
import UltimateTexasHoldemGame from './games/UltimateTexasHoldemGame';
import ThreeCardPokerGame from './games/ThreeCardPokerGame';
import CaribbeanStudGame from './games/CaribbeanStudGame';
import Crazy4PokerGame from './games/Crazy4PokerGame';
import HighCardFlushGame from './games/HighCardFlushGame';
import CasinoWarGame from './games/CasinoWarGame';
import DjWildPokerGame from './games/DjWildPokerGame';
import BlackjackSwitchGame from './games/BlackjackSwitchGame';
import DoubleDownMadnessGame from './games/DoubleDownMadnessGame';
import { ddmRules } from '@/lib/casino/doubledownmadness';
import VideoPokerGame from './games/VideoPokerGame';
import PaiGowGame from './games/PaiGowGame';
import MississippiStudGame from './games/MississippiStudGame';
import SicBoGame from './games/SicBoGame';
import KenoGame from './games/KenoGame';
import LetItRideGame from './games/LetItRideGame';

// Advantage mode changes the table rules, so the Rules & Limits modal lists them
// ahead of the standard descriptions.
const ADVANTAGE_RULES_BY_GAME = {
  blackjack: [
    '4-deck shoe with no cut card: every card is dealt before the shoe is reshuffled.',
    'Live Hi-Lo count in the felt — true count, with the running count beneath it.',
    '5-card Charlie: any player hand of five cards that has not busted wins automatically.',
    'A player natural is paid after the dealer finishes drawing when a Buster bet is live; the Buster bet pays only on a dealer bust.',
  ],
  freebet: [
    '4-deck shoe and the dealer busts at 22, so the free tokens carry no push risk.',
    'Free doubles on hard 9, 10 and 11, and free splits on 2s through 9s and Aces.',
    'Pot of Gold is capped at 20% of the table maximum, TriLux at 50%.',
  ],
  spanish21: [
    '6 Spanish decks with all four 10♠ added back into the shoe.',
    'Live Hi-Lo count in the felt — true count divided by 48-card decks left.',
    'Dealer stands on all 17s (S17) instead of hitting soft 17.',
    '5-card Charlie: any player hand of five cards that has not busted wins automatically.',
  ],
  blackjackswitch: [
    'Natural Blackjack pays 3:2 instead of 1:1, and a switched Blackjack counts as a natural.',
    'Dealer stands on all 17s (S17) instead of hitting soft 17.',
    'Early surrender on any two cards, and split Aces can be hit, doubled, or resplit.',
  ],
  roulette: [
    'The zero pocket is gone: 36 numbers, and no green betting spots.',
    'Winning bets pay a 2% bonus, rounded down to the lowest chip in the stake tier.',
  ],
  baccarat: [
    'No 5% banker commission — Banker pays 1:1.',
    'Player Natural 9 and Banker Natural 8 both pay 3:2.',
    'Either Pair is evaluated across the full 3-card hand instead of only the initial 2 cards.',
    'All 5 Treasures side bets push when the hand ends in a Tie.',
    'Cover All also pushes if either hand finishes with a 3-card total of 6.',
    'Dragon Bonus pushes when winning by 3 points (non-natural).',
  ],
  craps: [
    'Pass Line: a come-out 2 pushes instead of losing.',
    "Don't Pass: a come-out 11 pushes instead of losing.",
  ],
  ultimateth: [
    'On the flop you may Check, bet 2x or bet 3x (the B shortcut is on 3x).',
    'Checking the flop stops on the turn (4th card), where you can Check or bet 2x.',
  ],
  threecard: [
    'One dealer card is exposed before you act.',
  ],
  caribbeanstud: [
    'Two dealer cards are exposed before you act instead of one.',
    'The dealer qualifies with any Ace-high or better.',
  ],
  crazy4poker: [
    'On DiamondZ, finishing with exactly 3 diamonds pushes if at least one of them is the Ace or King of Diamonds.',
  ],
  paigow: [
    'Copies (exact ties) go to the player instead of the dealer.',
    'When no way of setting your seven cards can win a hand, the round settles straight away as a loss.',
  ],
  mississippistud: [
    'A pair of 10s wins: 10s and above win, 9s and below lose.',
  ],
  letitride: [
    'A pair of 8s or better wins; 7s and below lose.',
  ],
  videopoker: [
    'A joker is added to the deck and stands for any card that makes the best possible hand.',
  ],
  sicbo: [
    'Small, Big, Odd and Even win on any triple.',
  ],
  keno: [
    'Numbers run 1-74 only: 75-80 cannot be picked or drawn.',
  ],
  djwild: [
    'A second joker joins the deck (54 cards).',
    'One dealer card is exposed before you decide.',
    'The dealer always qualifies and the Blind bet keeps its standard paytable.',
  ],
  caribbeanstud: [
    "Two of the dealer's five cards are exposed before you decide.",
    'Dealer qualifies with any Ace-high or better instead of Ace-King.',
  ],
  crazy4poker: [
    'DiamondZ: a 3-diamond pool containing the Ace or King of Diamonds pushes instead of losing.',
  ],
  highcardflush: [
    'Dealer qualifies with a 3-card 7-high flush (7-3-2) instead of 9-high.',
    'Maximum Raise scales up to 2x on a 4-card flush, 3x on a 5-card flush, and 4x on 6 or 7 cards.',
  ],
  casinowar: [
    'On a second tie during War, your Raise wins with a 25% bonus and your Main Bet pushes.',
  ],
};

// ==========================================
// UNIFIED TABLE TIERS (ALL GAMES)
// ==========================================
// ULTIMATE TEXAS HOLD 'EM 7-CARD HAND EVALUATION
const GAME_MENU_ACCENTS = {
  amber: { active: 'border-amber-400 bg-gradient-to-br from-[#2b1d0b] to-[#160e06]', idle: 'border-amber-900 bg-[#1a1306] hover:border-amber-400', name: 'group-hover:text-amber-300', cta: 'text-amber-300' },
  purple: { active: 'border-purple-400 bg-gradient-to-br from-[#2a143a] to-[#180c25]', idle: 'border-purple-900 bg-[#160a24] hover:border-purple-400', name: 'group-hover:text-purple-300', cta: 'text-purple-300' },
  red: { active: 'border-red-400 bg-gradient-to-br from-[#381014] to-[#20090c]', idle: 'border-red-900 bg-[#1d080b] hover:border-red-400', name: 'group-hover:text-red-300', cta: 'text-red-300' },
  cyan: { active: 'border-cyan-400 bg-gradient-to-br from-[#102d42] to-[#081824]', idle: 'border-cyan-900 bg-[#0b1c2b] hover:border-cyan-400', name: 'group-hover:text-cyan-300', cta: 'text-cyan-300' },
  emerald: { active: 'border-emerald-400 bg-gradient-to-br from-[#103822] to-[#082013]', idle: 'border-emerald-900 bg-[#0a2215] hover:border-emerald-400', name: 'group-hover:text-emerald-300', cta: 'text-emerald-300' },
  teal: { active: 'border-teal-400 bg-gradient-to-br from-[#0f3636] to-[#071f20]', idle: 'border-teal-900 bg-[#071e1f] hover:border-teal-400', name: 'group-hover:text-teal-300', cta: 'text-teal-300' },
  green: { active: 'border-green-400 bg-gradient-to-br from-[#0f3319] to-[#081c0e]', idle: 'border-green-900 bg-[#08170c] hover:border-green-400', name: 'group-hover:text-green-300', cta: 'text-green-300' },
  lime: { active: 'border-lime-400 bg-gradient-to-br from-[#1f2c07] to-[#101704]', idle: 'border-lime-900 bg-[#0d1405] hover:border-lime-400', name: 'group-hover:text-lime-300', cta: 'text-lime-300' },
  yellow: { active: 'border-yellow-400 bg-gradient-to-br from-[#2d2607] to-[#171304]', idle: 'border-yellow-900 bg-[#141103] hover:border-yellow-400', name: 'group-hover:text-yellow-300', cta: 'text-yellow-300' },
  sky: { active: 'border-sky-400 bg-gradient-to-br from-[#082b3a] to-[#041621]', idle: 'border-sky-900 bg-[#051a24] hover:border-sky-400', name: 'group-hover:text-sky-300', cta: 'text-sky-300' },
  pink: { active: 'border-pink-400 bg-gradient-to-br from-[#350e22] to-[#1c0712]', idle: 'border-pink-900 bg-[#160510] hover:border-pink-400', name: 'group-hover:text-pink-300', cta: 'text-pink-300' },
  fuchsia: { active: 'border-fuchsia-400 bg-gradient-to-br from-[#2e0b31] to-[#180619]', idle: 'border-fuchsia-900 bg-[#140515] hover:border-fuchsia-400', name: 'group-hover:text-fuchsia-300', cta: 'text-fuchsia-300' },
  orange: { active: 'border-orange-400 bg-gradient-to-br from-[#3a1f14] to-[#24110c]', idle: 'border-orange-900 bg-[#23120a] hover:border-orange-400', name: 'group-hover:text-orange-300', cta: 'text-orange-300' },
  rose: { active: 'border-rose-400 bg-gradient-to-br from-[#3b0d17] to-[#1e060b]', idle: 'border-rose-900 bg-[#1c070c] hover:border-rose-400', name: 'group-hover:text-rose-300', cta: 'text-rose-300' },
  violet: { active: 'border-violet-400 bg-gradient-to-br from-[#2a1242] to-[#140724]', idle: 'border-violet-900 bg-[#150826] hover:border-violet-400', name: 'group-hover:text-violet-300', cta: 'text-violet-300' },
  indigo: { active: 'border-indigo-400 bg-gradient-to-br from-[#161a42] to-[#0b0e26]', idle: 'border-indigo-900 bg-[#0b0d24] hover:border-indigo-400', name: 'group-hover:text-indigo-300', cta: 'text-indigo-300' },
  blue: { active: 'border-blue-400 bg-gradient-to-br from-[#12204f] to-[#070f2b]', idle: 'border-blue-800 bg-[#0a1330] hover:border-blue-400', name: 'group-hover:text-blue-300', cta: 'text-blue-300' },
  tealDark: { active: 'border-teal-400 bg-gradient-to-br from-[#08302a] to-[#04120f]', idle: 'border-teal-700 bg-[#05211d] hover:border-teal-400', name: 'group-hover:text-teal-200', cta: 'text-teal-200' },
  slate: { active: 'border-slate-300 bg-gradient-to-br from-[#33373b] to-[#1b1e21]', idle: 'border-slate-700 bg-[#202326] hover:border-slate-300', name: 'group-hover:text-slate-200', cta: 'text-slate-300' },
};
GAME_MENU_ACCENTS.amberDark = GAME_MENU_ACCENTS.amber;

// Cards land on the felt one at a time; done() runs when the last one arrives.
const dealOneByOne = (cards, setCards, done) => {
  const STEP_MS = 110;
  setCards([]);
  cards.forEach((card, idx) => {
    setTimeout(() => {
      setCards((prev) => [...prev, card]);
      if (idx === cards.length - 1) done();
    }, 120 + idx * STEP_MS);
  });
};

export default function CasinoGames() {
  const navigate = useNavigate();
  const [showGameSelector, setShowGameSelector] = useState(true);
  const [menuGroup, setMenuGroup] = useState(/** @type {string | null} */ (null));

  useEffect(() => {
    if (showGameSelector) setMenuGroup(null);
  }, [showGameSelector]);
  const [showTableGamesMenu, setShowTableGamesMenu] = useState(false);
  const [showOtherGamesMenu, setShowOtherGamesMenu] = useState(false);
  const [showSessionModal, setShowSessionModal] = useState(() => loadSavedSessions().length === 0);

  // SESSIONS STATE
  const [sessions, setSessions] = useState(() => loadSavedSessions());
  const [activeSessionId, setActiveSessionId] = useState(() => {
    const saved = localStorage.getItem(ACTIVE_SESSION_KEY);
    return saved || (sessions[0]?.id || '');
  });

  const currentSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];
  const hasSession = sessions.length > 0;
  const isMultiplayer = currentSession?.mode === 'friends';
  const houseRulesMode = currentSession?.houseRulesMode || 'fair';
  const isAdvantage = houseRulesMode === 'advantage';
  const isRigged = houseRulesMode === 'rigged';
  const isUnfair = houseRulesMode === 'unfair' || isRigged;
  const isCraplessCraps = isUnfair && !isRigged;
  const [activeGame, setActiveGame] = useState('blackjack'); // synced from the session by the effect below
  // Free Bet Blackjack reuses the blackjack table but adds house-funded doubles/splits.
  const isFreeBet = activeGame === 'freebet';
  // Spanish 21 reuses the blackjack table with 48-card decks and 21 bonuses.
  const isSpanish21 = activeGame === 'spanish21';

  useEffect(() => {
    if (currentSession?.lastGame) {
      setActiveGame(currentSession.lastGame);
      setShowGameSelector(false);
    } else if (currentSession) {
      setShowGameSelector(true);
    }
  }, [activeSessionId, currentSession?.lastGame, sessions.length]);

  useEffect(() => {
    const list = loadSavedSessions();
    setSessions(list);
    if (list.length === 0) {
      setShowSessionModal(true);
      return;
    }
    const savedActiveId = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (savedActiveId && list.some((s) => s.id === savedActiveId)) {
      setActiveSessionId(savedActiveId);
    } else if (list.length > 0) {
      setActiveSessionId(list[0].id);
    }
  }, []);
  const [showBustedModal, setShowBustedModal] = useState(false);
  const [bustedSessionStats, setBustedSessionStats] = useState(/** @type {any} */ (null));

  const [newSessionNameInput, setNewSessionNameInput] = useState('');
  const [editingSessionId, setEditingSessionId] = useState(/** @type {string | null} */ (null));
  const [editingSessionName, setEditingSessionName] = useState('');

  // SESSION CREATION & MULTIPLAYER STATE
  const [sessionCreateTab, setSessionCreateTab] = useState('single'); // 'single' | 'friends'
  const [friendsStartingBankroll, setFriendsStartingBankroll] = useState('1000');
  const [friendsDealerChoice, setFriendsDealerChoice] = useState('system'); // 'system' | 'random' | playerName
  const [friendsDealerIsHouse, setFriendsDealerIsHouse] = useState(true); // default ON
  const [friendNamesList, setFriendNamesList] = useState(['Player 1', 'Player 2']);

  const [mpStage, setMpStage] = useState('wager'); // 'wager' | 'action' | 'reveal' | 'results'
  const [mpCurrentBetIndex, setMpCurrentBetIndex] = useState(0);
  const [mpCurrentActionIndex, setMpCurrentActionIndex] = useState(0);
  const [mpWagersPerPlayer, setMpWagersPerPlayer] = useState(/** @type {Record<string, any>} */ ({}));
  const [mpPlayerHands, setMpPlayerHands] = useState(/** @type {Record<string, any>} */ ({}));
  const [mpRoundResults, setMpRoundResults] = useState(/** @type {any[]} */ ([]));
  const [mpRoundSummaryHeader, setMpRoundSummaryHeader] = useState('');
  const [uthStage, setUthStage] = useState('betting'); // 'betting' | 'preflop' | 'flop' | 'turn' | 'river' | 'showdown'
  const [uthMpQueue, setUthMpQueue] = useState(/** @type {string[]} */ ([]));
  const [uthMpQueueIdx, setUthMpQueueIdx] = useState(0);
  const [msStage, setMsStage] = useState('betting'); // 'betting' | 'street3' | 'street4' | 'street5' | 'showdown'
  const [msMpQueue, setMsMpQueue] = useState(/** @type {string[]} */ ([]));
  const [msMpQueueIdx, setMsMpQueueIdx] = useState(0);
  const [lirStage, setLirStage] = useState('betting'); // 'betting' | 'decision1' | 'decision2' | 'showdown'
  const [lirMpQueue, setLirMpQueue] = useState(/** @type {string[]} */ ([]));
  const [lirMpQueueIdx, setLirMpQueueIdx] = useState(0);

  const isDealerHouseOn = currentSession?.dealerIsHouse !== false; // default true

  const activeBettors = isMultiplayer
    ? (currentSession?.players || []).filter((p) => p.status !== 'completed' && p.name !== currentSession?.assignedDealer)
    : [];
  const currentMpBettor = isMultiplayer
    ? (activeGame === 'ultimateth' && (uthStage === 'flop' || uthStage === 'turn' || uthStage === 'river') && uthMpQueue[uthMpQueueIdx]
        ? activeBettors.find((p) => p.id === uthMpQueue[uthMpQueueIdx]) || activeBettors[0]
        : activeGame === 'mississippistud' && (msStage === 'street4' || msStage === 'street5') && msMpQueue[msMpQueueIdx]
        ? activeBettors.find((p) => p.id === msMpQueue[msMpQueueIdx]) || activeBettors[0]
        : activeGame === 'letitride' && lirStage === 'decision2' && lirMpQueue[lirMpQueueIdx]
        ? activeBettors.find((p) => p.id === lirMpQueue[lirMpQueueIdx]) || activeBettors[0]
        : (mpStage === 'action' ? activeBettors[mpCurrentActionIndex] : activeBettors[mpCurrentBetIndex]) || activeBettors[0])
    : null;

  const bankroll = isMultiplayer
    ? (currentMpBettor ? currentMpBettor.bankroll : 1000)
    : (currentSession ? currentSession.bankroll : DEFAULT_STARTING_BANKROLL);

  // Switch Dealer during active session
  const handleSwitchSessionDealer = (newDealerName) => {
    clearUthTimeouts();
    setSessions((prev) => {
      const updated = prev.map((s) => {
        if (s.id === activeSessionId) {
          const isHouse = newDealerName.toLowerCase() === 'system' || newDealerName.toLowerCase() === 'house';
          return {
            ...s,
            assignedDealer: isHouse ? 'House' : newDealerName,
            dealerChoice: isHouse ? 'system' : newDealerName,
          };
        }
        return s;
      });
      persistCasinoSessions(updated, activeSessionId);
      return updated;
    });
    setMpCurrentBetIndex(0);
    setMpCurrentActionIndex(0);
    setMpStage('wager');
    clearTcpTimeouts();
    setUthBets({ ante: 0, blind: 0, trips: 0, play: 0 });
    setUthInputTexts({ ante: '0', blind: '0', trips: '0' });
    setUthStage('betting');
    setUthPlayerCards([]);
    setUthDealerCards([]);
    setUthCommunityCards([]);
    setUthDeck([]);
    uthDeckRef.current = [];
    uthDealerCardsRef.current = [];
    uthCommunityCardsRef.current = [];
    uthMpPlayersRef.current = {};
    setUthMpPlayers({});
    setUthMpQueue([]);
    setUthMpQueueIdx(0);
    setUthCardsRevealed(true);
    setUthPlayerHandEval(null);
    setUthDealerHandEval(null);
    setUthDealerQualifies(false);
    setUthResultBanner(null);
    setUthDealing(false);
    tcpDeckRef.current = [];
    tcpDealerCardsRef.current = [];
    tcpMpPlayersRef.current = {};
    setTcpBets({ ante: 0, pairPlus: 0, sixCard: 0, play: 0 });
    setTcpInputTexts({ ante: '0', pairPlus: '0', sixCard: '0' });
    setTcpStage('betting');
    setTcpPlayerCards([]);
    setTcpDealerCards([]);
    setTcpCardsRevealed(true);
    setTcpResultBanner(null);
    setTcpError('');
    setTcpDealing(false);
    setTcpMpPlayers({});
    clearVpTimeouts();
    vpDeckRef.current = [];
    vpDealtKeysRef.current = new Set();
    vpMpResultsRef.current = [];
    setVpStage('betting');
    setVpHand([]);
    setVpHeld([false, false, false, false, false]);
    setVpDealing(false);
    setVpResultBanner(null);
    setVpError('');
    clearPgTimeouts();
    pgDeckRef.current = [];
    pgDealerCardsRef.current = [];
    pgMpPlayersRef.current = {};
    setPgBets({ main: 0, aceHigh: 0, fortune: 0 });
    setPgInputTexts({ main: '0', aceHigh: '0', fortune: '0' });
    setPgStage('betting');
    setPgPlayerCards([]);
    setPgCardLocations(['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']);
    setPgDealerCards([]);
    setPgDealerHigh([]);
    setPgDealerLow([]);
    setPgDealerSplitShown(false);
    setPgDealerAutoPush(false);
    setPgCardsRevealed(true);
    setPgResultBanner(null);
    setPgError('');
    setPgDealing(false);
    setPgMpPlayers({});
    clearMsTimeouts();
    msDeckRef.current = [];
    msCommunityCardsRef.current = [];
    msMpPlayersRef.current = {};
    setMsBets({ ante: 0, bonus3: 0, street3: 0, street4: 0, street5: 0 });
    setMsInputTexts({ ante: '0', bonus3: '0' });
    setMsStage('betting');
    setMsPlayerCards([]);
    setMsCommunityCards([]);
    setMsMpPlayers({});
    setMsMpQueue([]);
    setMsMpQueueIdx(0);
    setMsCardsRevealed(true);
    setMsResultBanner(null);
    setMsError('');
    setMsDealing(false);
    clearSicboTimeouts();
    setSicboBets([]);
    setSicboInputTexts({});
    setSicboRolling(false);
    setSicboResultBanner(null);
    setSicboError('');
    clearKenoTimers();
    setKenoAutoplayMode('none');
    setKenoAutoplayRemaining(0);
    setKenoAutoplayTotal(0);
    setKenoAutoplaySummary(null);
    setKenoDrawing(false);
    setKenoDrawnNumbers([]);
    setKenoRevealedCount(0);
    setKenoResultBanner(null);
    setMpPendingKenoResults(null);
    setKenoError('');
    clearLirTimeouts();
    lirDeckRef.current = [];
    lirCommunityCardsRef.current = [];
    lirMpPlayersRef.current = {};
    setLirBets({ base: 0, bonus3: 0 });
    setLirInputTexts({ base: '0', bonus3: '0' });
    setLirStage('betting');
    setLirPlayerCards([]);
    setLirCommunityCards([]);
    setLirSpot1Active(true);
    setLirSpot2Active(true);
    setLirMpPlayers({});
    setLirMpQueue([]);
    setLirMpQueueIdx(0);
    setLirCardsRevealed(true);
    setLirResultBanner(null);
    setLirError('');
    setLirDealing(false);
  };

  // Toggle Dealer Is House setting
  const handleToggleDealerIsHouse = () => {
    setSessions((prev) => {
      const updated = prev.map((s) => {
        if (s.id === activeSessionId) {
          const currentVal = s.dealerIsHouse !== undefined ? s.dealerIsHouse : true;
          return {
            ...s,
            dealerIsHouse: !currentVal,
          };
        }
        return s;
      });
      persistCasinoSessions(updated, activeSessionId);
      return updated;
    });
  };

  // Multiplayer Round Settlement Helper
  const updateMpRoundSettlement = (roundResults) => {
    const sessionMainDelta = roundResults.reduce((sum, r) => sum + Math.round(r.mainNet || 0), 0);
    const sessionSideDelta = roundResults.reduce((sum, r) => sum + Math.round(r.sideNet || 0), 0);

    setSessions((prev) => {
      const updated = prev.map((s) => {
        if (s.id === activeSessionId && s.mode === 'friends') {
          let dealerNetHouseChange = 0;
          const updatedPlayers = (s.players || []).map((p) => {
            const res = roundResults.find((r) => r.playerId === p.id);
            if (res) {
              // p.bankroll had wagers deducted at bet time, so add totalPayout to reach bankrollBeforeBet + netProfit
              const roundedPayout = Math.round(res.totalPayout || 0);
              const roundedProfit = Math.round(res.netProfit || 0);
              const newBal = Math.max(0, Math.round(p.bankroll + roundedPayout));
              const isBust = newBal <= 0;
              dealerNetHouseChange -= roundedProfit;
              const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
              return {
                ...p,
                bankroll: newBal,
                roundsPlayed: (p.roundsPlayed || 0) + 1,
                biggestWin: Math.max(p.biggestWin || 0, roundedProfit > 0 ? roundedProfit : 0),
                biggestLoss: Math.max(p.biggestLoss || 0, roundedProfit < 0 ? Math.abs(roundedProfit) : 0),
                peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                gameStats: addGameStatDelta(p.gameStats, activeGame, res.mainNet || 0, res.sideNet || 0, 1),
                gameHistory: appendGameHistory(p.gameHistory, activeGame, [roundedProfit]),
                chipHistory: [...pHist, newBal].slice(-200),
                status: isBust ? 'completed' : p.status || 'active',
              };
            }
            return p;
          });

          let finalPlayers = updatedPlayers;
          if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
            finalPlayers = updatedPlayers.map((p) => {
              if (p.name === s.assignedDealer) {
                const newBal = Math.max(0, Math.round(p.bankroll + dealerNetHouseChange));
                const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                return {
                  ...p,
                  bankroll: newBal,
                  roundsPlayed: (p.roundsPlayed || 0) + 1,
                  biggestWin: Math.max(p.biggestWin || 0, dealerNetHouseChange > 0 ? Math.round(dealerNetHouseChange) : 0),
                  biggestLoss: Math.max(p.biggestLoss || 0, dealerNetHouseChange < 0 ? Math.round(Math.abs(dealerNetHouseChange)) : 0),
                  peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                  gameStats: addGameStatDelta(p.gameStats, activeGame, -sessionMainDelta, -sessionSideDelta, 1),
                  gameHistory: appendGameHistory(p.gameHistory, activeGame, [Math.round(dealerNetHouseChange)]),
                  chipHistory: [...dHist, newBal].slice(-200),
                };
              }
              return p;
            });
          }

          const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
          const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

          return {
            ...s,
            players: finalPlayers,
            roundsPlayed: (s.roundsPlayed || 0) + 1,
            gameStats: addGameStatDelta(s.gameStats, activeGame, sessionMainDelta, sessionSideDelta, 1),
            gameHistory: appendGameHistory(s.gameHistory, activeGame, [Math.round(sessionMainDelta + sessionSideDelta)]),
            chipHistory: [...sessHist, totalGroupChips].slice(-400),
            lastPlayed: Date.now(),
          };
        }
        return s;
      });

      persistCasinoSessions(updated, activeSessionId);
      return updated;
    });

    setMpRoundResults(roundResults);
    setMpStage('results');
  };

  // Session updater that tracks stats and handles busts only after all bets resolve
  const updateSessionStats = (
    netProfit,
    newBankroll,
    { checkBust = false, incrementRound = true, mainNetDelta = /** @type {number | null} */ (null), sideNetDelta = 0, gameKey = activeGame } = {}
  ) => {
    setSessions((prev) => {
      let isBusted = false;
      let finishedStats = /** @type {any} */ (null);

      const updated = prev.map((s) => {
        if (s.id === activeSessionId) {
          const roundedNet = Math.round(netProfit || 0);
          const roundedBankroll = Math.max(0, Math.round(newBankroll || 0));
          const rounds = incrementRound ? (s.roundsPlayed || 0) + 1 : (s.roundsPlayed || 0);
          const bigWin = incrementRound
            ? Math.max(s.biggestWin || 0, roundedNet > 0 ? roundedNet : 0)
            : (s.biggestWin || 0);
          const bigLoss = incrementRound
            ? Math.max(s.biggestLoss || 0, roundedNet < 0 ? Math.abs(roundedNet) : 0)
            : (s.biggestLoss || 0);
          const peak = Math.max(s.peakBankroll || s.initialBankroll || DEFAULT_STARTING_BANKROLL, roundedBankroll);
          const sDelta = Math.round(sideNetDelta || 0);
          const mDelta = mainNetDelta !== null ? Math.round(mainNetDelta) : roundedNet - sDelta;
          const nextGameStats = incrementRound
            ? addGameStatDelta(s.gameStats, gameKey, mDelta, sDelta, 1)
            : normalizeGameStats(s.gameStats);
          const prevHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || DEFAULT_STARTING_BANKROLL, s.bankroll ?? DEFAULT_STARTING_BANKROLL, 400);
          const nextChipHistory = incrementRound ? [...prevHist, roundedBankroll].slice(-400) : prevHist;
          const nextGameHistory = incrementRound
            ? appendGameHistory(s.gameHistory, gameKey, [roundedNet])
            : s.gameHistory;

          const willBust = checkBust && roundedBankroll <= 0;
          if (willBust) {
            isBusted = true;
            finishedStats = {
              name: s.name,
              roundsPlayed: rounds,
              initialBankroll: s.initialBankroll || DEFAULT_STARTING_BANKROLL,
              peakBankroll: peak,
              biggestWin: bigWin,
              biggestLoss: bigLoss,
              gameStats: nextGameStats,
              gameHistory: nextGameHistory,
              chipHistory: nextChipHistory,
              challengeGame: s.challengeGame || null,
            };
          }

          return {
            ...s,
            bankroll: roundedBankroll,
            roundsPlayed: rounds,
            biggestWin: bigWin,
            biggestLoss: bigLoss,
            peakBankroll: peak,
            gameStats: nextGameStats,
            gameHistory: nextGameHistory,
            chipHistory: nextChipHistory,
            status: willBust ? 'completed' : s.status || 'active',
            completedAt: willBust ? Date.now() : s.completedAt,
            lastPlayed: Date.now(),
            lastGame: activeGame,
          };
        }
        return s;
      });

      persistCasinoSessions(updated, activeSessionId);

      if (isBusted && finishedStats) {
        if (finishedStats.challengeGame) {
          challengeStateRef.current = resetChallengeGame(challengeStateRef.current, finishedStats.challengeGame);
          saveChallengeState(challengeStateRef.current);
        }
        setBustedSessionStats(finishedStats);
        setShowBustedModal(true);
      }

      return updated;
    });
  };

  const recordBatchKenoRounds = (roundSummaries) => {
    if (!Array.isArray(roundSummaries) || roundSummaries.length === 0) return;
    setSessions((prev) => {
      let isBusted = false;
      let finishedStats = /** @type {any} */ (null);

      const updated = prev.map((s) => {
        if (s.id === activeSessionId) {
          let rounds = s.roundsPlayed || 0;
          let bigWin = s.biggestWin || 0;
          let bigLoss = s.biggestLoss || 0;
          let peak = s.peakBankroll || s.initialBankroll || DEFAULT_STARTING_BANKROLL;
          let totalNet = 0;
          let finalBal = s.bankroll ?? DEFAULT_STARTING_BANKROLL;
          let hist = normalizeChipHistory(s.chipHistory, s.initialBankroll || DEFAULT_STARTING_BANKROLL, finalBal, 400);
          let gameHist = s.gameHistory;

          roundSummaries.forEach((r) => {
            const net = Math.round(r.netProfit || 0);
            const bal = Math.max(0, Math.round(r.newBankroll || 0));
            rounds += 1;
            if (net > 0) bigWin = Math.max(bigWin, net);
            if (net < 0) bigLoss = Math.max(bigLoss, Math.abs(net));
            peak = Math.max(peak, bal);
            totalNet += net;
            finalBal = bal;
            hist = [...hist, bal].slice(-400);
            gameHist = appendGameHistory(gameHist, 'keno', [net]);
          });

          const nextGameStats = addGameStatDelta(s.gameStats, 'keno', totalNet, 0, roundSummaries.length);
          const willBust = finalBal <= 0;
          if (willBust) {
            isBusted = true;
            finishedStats = {
              name: s.name,
              roundsPlayed: rounds,
              initialBankroll: s.initialBankroll || DEFAULT_STARTING_BANKROLL,
              peakBankroll: peak,
              biggestWin: bigWin,
              biggestLoss: bigLoss,
              gameStats: nextGameStats,
              gameHistory: gameHist,
              chipHistory: hist,
              challengeGame: s.challengeGame || null,
            };
          }

          return {
            ...s,
            bankroll: finalBal,
            roundsPlayed: rounds,
            biggestWin: bigWin,
            biggestLoss: bigLoss,
            peakBankroll: peak,
            gameStats: nextGameStats,
            gameHistory: gameHist,
            chipHistory: hist,
            status: willBust ? 'completed' : s.status || 'active',
            completedAt: willBust ? Date.now() : s.completedAt,
            lastPlayed: Date.now(),
            lastGame: 'keno',
          };
        }
        return s;
      });

      persistCasinoSessions(updated, activeSessionId);

      if (isBusted && finishedStats) {
        if (finishedStats.challengeGame) {
          challengeStateRef.current = resetChallengeGame(challengeStateRef.current, finishedStats.challengeGame);
          saveChallengeState(challengeStateRef.current);
        }
        setBustedSessionStats(finishedStats);
        setShowBustedModal(true);
      }

      return updated;
    });
  };

  const setBankroll = (action) => {
    if (typeof action === 'function') {
      const nextVal = action(bankroll);
      const diff = nextVal - bankroll;
      updateSessionStats(diff, nextVal, { checkBust: false, incrementRound: false });
    } else {
      const diff = action - bankroll;
      updateSessionStats(diff, action, { checkBust: false, incrementRound: false });
    }
  };

  // MODALS
  const [showBettingLimitsModal, setShowBettingLimitsModal] = useState(false);
  const [showSideBetRulesModal, setShowSideBetRulesModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showChallengesPanel, setShowChallengesPanel] = useState(false);
  const [challengeNotice, setChallengeNotice] = useState('');
  const challengeNoticeTimer = useRef(/** @type {any} */ (null));
  const flashChallengeNotice = (msg) => {
    setChallengeNotice(msg);
    clearTimeout(challengeNoticeTimer.current);
    challengeNoticeTimer.current = setTimeout(() => setChallengeNotice(''), 2600);
  };
  const [searchParams, setSearchParams] = useSearchParams();
  // Deep link from the start screen: /casino?challenges=1 opens the challenge list.
  const openChallengesPanel = () => {
    setShowSessionModal(false);
    setShowGameSelector(false);
    setShowTableGamesMenu(false);
    setShowOtherGamesMenu(false);
    setShowChallengesPanel(true);
  };
  useEffect(() => {
    if (searchParams.get('challenges') !== '1') return;
    openChallengesPanel();
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);
  const challengeStateRef = useRef(loadChallengeState());
  // Challenges only advance while a challenge session is the active session.
  const challengeSession = currentSession?.challengeId ? currentSession : null;
  const challengeMode = Boolean(challengeSession);
  const recordChallenge = (recorder, payload) => {
    if (!challengeMode) return;
    challengeStateRef.current = syncChallengeMeta(recorder(challengeStateRef.current, payload));
    saveChallengeState(challengeStateRef.current);
  };
  const [statsChartPlayerId, setStatsChartPlayerId] = useState('all');
  const [expandedStatsSessionId, setExpandedStatsSessionId] = useState(/** @type {string | null} */ (null));

  // Challenge runs use an isolated bankroll counted in units: 1-10 units per wager.
  const CHALLENGE_TABLE = {
    id: 'high',
    name: 'Challenge Table',
    minBet: CHALLENGE_MIN_BET * CHALLENGE_UNIT,
    maxBet: CHALLENGE_MAX_BET * CHALLENGE_UNIT,
    unlock: 0,
    chips: [1 * CHALLENGE_UNIT, 2 * CHALLENGE_UNIT, 5 * CHALLENGE_UNIT],
  };
  const challengeTableTier = (tier) => (challengeMode ? { ...CHALLENGE_TABLE } : tier);
  const challengeVpTier = (tier) => (challengeMode ? { ...tier, coinValue: CHALLENGE_UNIT } : tier);

  // A challenge session is locked to the table it was started from.
  useEffect(() => {
    if (challengeMode && challengeSession.challengeGame && activeGame !== challengeSession.challengeGame) {
      setActiveGame(challengeSession.challengeGame);
    }
  }, [challengeMode, challengeSession?.challengeGame, activeGame]);

  // STAKES TIERS — one shared selection so switching games keeps your stakes
  const [stakesTierId, setStakesTierIdState] = useState(() => {
    try {
      return localStorage.getItem('casino_stakes_tier') || 'micro';
    } catch {
      return 'micro';
    }
  });
  const setStakesTierId = (id) => {
    setStakesTierIdState(id);
    try {
      localStorage.setItem('casino_stakes_tier', id);
    } catch {
      /* storage unavailable */
    }
  };
  const [bjTierId, setBjTierId] = [stakesTierId, setStakesTierId];
  const [rouletteTierId, setRouletteTierId] = [stakesTierId, setStakesTierId];
  const [baccaratTierId, setBaccaratTierId] = [stakesTierId, setStakesTierId];
  const [uthTierId, setUthTierId] = [stakesTierId, setStakesTierId];
  const [tcpTierId, setTcpTierId] = [stakesTierId, setStakesTierId];
  const [vpTierId, setVpTierId] = [stakesTierId, setStakesTierId];
  const [pgTierId, setPgTierId] = [stakesTierId, setStakesTierId];
  const [msTierId, setMsTierId] = [stakesTierId, setStakesTierId];
  const [sicboTierId, setSicboTierId] = [stakesTierId, setStakesTierId];
  const [kenoTierId, setKenoTierId] = [stakesTierId, setStakesTierId];
  const [lirTierId, setLirTierId] = [stakesTierId, setStakesTierId];

  // CRAPS STATE
  const [crapsTierId, setCrapsTierId] = [stakesTierId, setStakesTierId];
  const currentCrapsTier = challengeTableTier(CRAPS_TABLE_TIERS.find((t) => t.id === crapsTierId) || CRAPS_TABLE_TIERS[0]);
  const [crapsSelectedChip, setCrapsSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentCrapsTier.chips[0]));
  const [crapsInputTexts, setCrapsInputTexts] = useState(/** @type {Record<string, string>} */ ({}));

  useEffect(() => {
    setCrapsSelectedChip(currentCrapsTier.chips[0]);
    if (!crapsPoint) {
      setCrapsBets({});
      setCrapsLastBets({});
      setCrapsInputTexts({});
    }
  }, [crapsTierId]);

  const [crapsPoint, setCrapsPoint] = useState(/** @type {number | null} */ (null)); // null (Off) or 4, 5, 6, 8, 9, 10
  const [crapsBets, setCrapsBets] = useState(/** @type {Record<string, number>} */ ({}));
  const [crapsLastBets, setCrapsLastBets] = useState(/** @type {Record<string, number>} */ ({}));
  const [crapsHitsTracker, setCrapsHitsTracker] = useState(() => /** @type {Set<number>} */ (new Set()));
  const [crapsLastDice, setCrapsLastDice] = useState([3, 4]);
  const [crapsRolling, setCrapsRolling] = useState(false);
  const [crapsResultBanner, setCrapsResultBanner] = useState(/** @type {any} */ (null));
  const [crapsHistory, setCrapsHistory] = useState(/** @type {any[]} */ ([]));
  const [crapsShooterStreak, setCrapsShooterStreak] = useState(0);
  const [crapsPassHits, setCrapsPassHits] = useState(0);
  const [crapsDontPassHits, setCrapsDontPassHits] = useState(0);
  const [crapsError, setCrapsError] = useState('');

  useEffect(() => {
    const forbidden = isCraplessCraps
      ? ['dontPass', 'dontCome', 'layOdds']
      : isRigged
      ? ['place2', 'place3', 'place11', 'place12', 'takeOdds', 'layOdds']
      : ['place2', 'place3', 'place11', 'place12'];
    setCrapsBets((prev) => {
      let changed = false;
      const next = { ...prev };
      forbidden.forEach((k) => {
        if (next[k]) {
          delete next[k];
          changed = true;
        }
      });
      return changed ? next : prev;
    });
    setCrapsInputTexts((prev) => {
      let changed = false;
      const next = { ...prev };
      forbidden.forEach((k) => {
        if (next[k]) {
          delete next[k];
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [isCraplessCraps, isRigged]);

  // CRAPS MULTIPLAYER BET SELECTION MODE
  const [mpCrapsBettingMode, setMpCrapsBettingMode] = useState('select_player'); // 'select_player' | 'editing_player'
  const [mpCrapsEditingPlayerId, setMpCrapsEditingPlayerId] = useState(/** @type {string | null} */ (null));

  // ULTIMATE TEXAS HOLD 'EM STATE
  const currentUthTier = challengeTableTier(UTH_TABLE_TIERS.find((t) => t.id === uthTierId) || UTH_TABLE_TIERS[0]);
  const [uthSelectedChip, setUthSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentUthTier.chips[0]));

  useEffect(() => {
    setUthSelectedChip(currentUthTier.chips[0]);
  }, [uthTierId]);

  const [uthBets, setUthBets] = useState({ ante: 0, blind: 0, trips: 0, play: 0 });
  const [uthLastBets, setUthLastBets] = useState({ ante: 0, blind: 0, trips: 0, play: 0 });
  const [uthLastBetsByPlayer, setUthLastBetsByPlayer] = useState(/** @type {Record<string, any>} */ ({}));
  const [uthInputTexts, setUthInputTexts] = useState({ ante: '0', blind: '0', trips: '0' });
  const [uthPlayerCards, setUthPlayerCards] = useState(/** @type {any[]} */ ([]));
  const [uthDealerCards, setUthDealerCards] = useState(/** @type {any[]} */ ([]));
  const [uthCommunityCards, setUthCommunityCards] = useState(/** @type {any[]} */ ([]));
  const [uthDeck, setUthDeck] = useState(/** @type {any[]} */ ([]));
  const [uthDealing, setUthDealing] = useState(false);
  const [uthCardsRevealed, setUthCardsRevealed] = useState(true);
  const [uthPlayerHandEval, setUthPlayerHandEval] = useState(/** @type {any} */ (null));
  const [uthDealerHandEval, setUthDealerHandEval] = useState(/** @type {any} */ (null));
  const [uthDealerQualifies, setUthDealerQualifies] = useState(false);
  const [uthResultBanner, setUthResultBanner] = useState(/** @type {any} */ (null));
  const [uthError, setUthError] = useState('');
  const [uthMpPlayers, setUthMpPlayers] = useState(/** @type {Record<string, any>} */ ({}));
  const uthStartBankrollRef = useRef(0);
  const uthTimeoutsRef = useRef(/** @type {any[]} */ ([]));
  const uthDeckRef = useRef(/** @type {any[]} */ ([]));
  const uthDealerCardsRef = useRef(/** @type {any[]} */ ([]));
  const uthCommunityCardsRef = useRef(/** @type {any[]} */ ([]));
  const uthMpPlayersRef = useRef(/** @type {Record<string, any>} */ ({}));

  const drawUniqueUthCard = (deckArr, extraCards = []) => {
    const usedKeys = new Set();
    const register = (c) => {
      if (c && c.rank && c.suit) usedKeys.add(`${c.rank}-${c.suit}`);
    };
    uthDealerCardsRef.current.forEach(register);
    uthCommunityCardsRef.current.forEach(register);
    Object.values(uthMpPlayersRef.current).forEach((entry) => {
      (entry?.cards || []).forEach(register);
    });
    (extraCards || []).forEach(register);

    while (deckArr.length > 0) {
      const card = deckArr.pop();
      const key = `${card.rank}-${card.suit}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        return card;
      }
    }
    const fallback = create1DeckShoe().find((c) => !usedKeys.has(`${c.rank}-${c.suit}`));
    return fallback || create1DeckShoe()[0];
  };

  const clearUthTimeouts = () => {
    uthTimeoutsRef.current.forEach((id) => clearTimeout(id));
    uthTimeoutsRef.current = [];
  };

  const scheduleUth = (fn, ms) => {
    const id = setTimeout(fn, ms);
    uthTimeoutsRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      uthTimeoutsRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  // 3 CARD POKER STATE & HELPERS
  const currentTcpTier = challengeTableTier(TCP_TABLE_TIERS.find((t) => t.id === tcpTierId) || TCP_TABLE_TIERS[0]);
  // Casino War reuses the poker table chip tiers.
  const currentWarTier = currentTcpTier;
  const [tcpSelectedChip, setTcpSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentTcpTier.chips[0]));

  useEffect(() => {
    setTcpSelectedChip(currentTcpTier.chips[0]);
  }, [tcpTierId]);

  const [tcpBets, setTcpBets] = useState({ ante: 0, pairPlus: 0, sixCard: 0, play: 0 });
  const [tcpLastBets, setTcpLastBets] = useState({ ante: 0, pairPlus: 0, sixCard: 0, play: 0 });
  const [tcpLastBetsByPlayer, setTcpLastBetsByPlayer] = useState(/** @type {Record<string, any>} */ ({}));
  const [tcpInputTexts, setTcpInputTexts] = useState({ ante: '0', pairPlus: '0', sixCard: '0' });
  const [tcpStage, setTcpStage] = useState('betting'); // 'betting' | 'decision' | 'showdown'
  const [tcpPlayerCards, setTcpPlayerCards] = useState(/** @type {any[]} */ ([]));
  const [tcpDealerCards, setTcpDealerCards] = useState(/** @type {any[]} */ ([]));
  const [tcpDealing, setTcpDealing] = useState(false);
  const [tcpCardsRevealed, setTcpCardsRevealed] = useState(true);
  const [tcpResultBanner, setTcpResultBanner] = useState(/** @type {any} */ (null));
  const [tcpError, setTcpError] = useState('');
  const [tcpMpPlayers, setTcpMpPlayers] = useState(/** @type {Record<string, any>} */ ({}));
  const tcpStartBankrollRef = useRef(0);
  const tcpTimeoutsRef = useRef(/** @type {any[]} */ ([]));
  const tcpDeckRef = useRef(/** @type {any[]} */ ([]));
  const tcpDealerCardsRef = useRef(/** @type {any[]} */ ([]));
  const tcpMpPlayersRef = useRef(/** @type {Record<string, any>} */ ({}));

  const clearTcpTimeouts = () => {
    tcpTimeoutsRef.current.forEach((id) => clearTimeout(id));
    tcpTimeoutsRef.current = [];
  };

  const scheduleTcp = (fn, ms) => {
    const id = setTimeout(fn, ms);
    tcpTimeoutsRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      tcpTimeoutsRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  // VIDEO POKER (JACKS OR BETTER) STATE & HELPERS
  const currentVpTier = challengeVpTier(VP_TABLE_TIERS.find((t) => t.id === vpTierId) || VP_TABLE_TIERS[0]);
  const [vpCoins, setVpCoins] = useState(1);
  const [vpStage, setVpStage] = useState('betting'); // 'betting' | 'hold' | 'settled'
  const [vpHand, setVpHand] = useState(/** @type {any[]} */ ([]));
  const [vpHeld, setVpHeld] = useState([false, false, false, false, false]);
  const [vpDealing, setVpDealing] = useState(false);
  const [vpResultBanner, setVpResultBanner] = useState(/** @type {any} */ (null));
  const [vpError, setVpError] = useState('');
  const vpStartBankrollRef = useRef(0);
  const vpDeckRef = useRef(/** @type {any[]} */ ([]));
  const vpDealtKeysRef = useRef(/** @type {Set<string>} */ (new Set()));
  const vpTimeoutsRef = useRef(/** @type {any[]} */ ([]));
  const vpMpResultsRef = useRef(/** @type {any[]} */ ([]));

  const clearVpTimeouts = () => {
    vpTimeoutsRef.current.forEach((id) => clearTimeout(id));
    vpTimeoutsRef.current = [];
  };

  const scheduleVp = (fn, ms) => {
    const id = setTimeout(fn, ms);
    vpTimeoutsRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      vpTimeoutsRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    setVpError('');
  }, [vpTierId]);

  useEffect(() => {
    if (activeGame !== 'videopoker' || vpStage === 'hold' || vpDealing) return;
    if (bankroll > 0 && bankroll < currentVpTier.coinValue) {
      const affordable = [...VP_TABLE_TIERS].reverse().find((t) => bankroll >= t.coinValue) || VP_TABLE_TIERS[0];
      if (affordable.id !== vpTierId) {
        setVpTierId(affordable.id);
        return;
      }
    }
    const maxAffordable = Math.min(5, Math.max(1, Math.floor(bankroll / currentVpTier.coinValue)));
    if (vpCoins > maxAffordable) {
      setVpCoins(maxAffordable);
    }
  }, [activeGame, vpTierId, currentVpTier.coinValue, bankroll, vpStage, vpDealing, vpCoins]);

  // FACE UP PAI GOW POKER STATE & HELPERS
  const currentPgTier = challengeTableTier(PG_TABLE_TIERS.find((t) => t.id === pgTierId) || PG_TABLE_TIERS[0]);
  const [pgSelectedChip, setPgSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentPgTier.chips[0]));

  useEffect(() => {
    setPgSelectedChip(currentPgTier.chips[0]);
  }, [pgTierId]);

  const [pgBets, setPgBets] = useState({ main: 0, aceHigh: 0, fortune: 0 });
  const [pgLastBets, setPgLastBets] = useState({ main: 0, aceHigh: 0, fortune: 0 });
  const [pgLastBetsByPlayer, setPgLastBetsByPlayer] = useState(/** @type {Record<string, any>} */ ({}));
  const [pgInputTexts, setPgInputTexts] = useState({ main: '0', aceHigh: '0', fortune: '0' });
  const [pgStage, setPgStage] = useState('betting'); // 'betting' | 'setting' | 'showdown'
  const [pgPlayerCards, setPgPlayerCards] = useState(/** @type {any[]} */ ([]));
  const [pgCardLocations, setPgCardLocations] = useState(/** @type {Array<'hi' | 'lo'>} */ (['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']));
  const [pgDealerCards, setPgDealerCards] = useState(/** @type {any[]} */ ([]));
  const [pgDealerHigh, setPgDealerHigh] = useState(/** @type {any[]} */ ([]));
  const [pgDealerLow, setPgDealerLow] = useState(/** @type {any[]} */ ([]));
  const [pgDealerSplitShown, setPgDealerSplitShown] = useState(false);
  const [pgDealerAutoPush, setPgDealerAutoPush] = useState(false);
  const [pgDealing, setPgDealing] = useState(false);
  const [pgCardsRevealed, setPgCardsRevealed] = useState(true);
  const [pgResultBanner, setPgResultBanner] = useState(/** @type {any} */ (null));
  const [pgError, setPgError] = useState('');
  const [pgMpPlayers, setPgMpPlayers] = useState(/** @type {Record<string, any>} */ ({}));
  const pgStartBankrollRef = useRef(0);
  const pgTimeoutsRef = useRef(/** @type {any[]} */ ([]));
  const pgDeckRef = useRef(/** @type {any[]} */ ([]));
  const pgDealerCardsRef = useRef(/** @type {any[]} */ ([]));
  const pgMpPlayersRef = useRef(/** @type {Record<string, any>} */ ({}));

  const clearPgTimeouts = () => {
    pgTimeoutsRef.current.forEach((id) => clearTimeout(id));
    pgTimeoutsRef.current = [];
  };

  const schedulePg = (fn, ms) => {
    const id = setTimeout(fn, ms);
    pgTimeoutsRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      pgTimeoutsRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  const getRestorablePgBets = (prevBets, availBankroll) => {
    const main = Math.max(0, Math.round(prevBets?.main || 0));
    const aceHigh = Math.max(0, Math.round(prevBets?.aceHigh || 0));
    const fortune = Math.max(0, Math.round(prevBets?.fortune || 0));
    const needed = main + aceHigh + fortune;
    if (needed > 0 && needed <= availBankroll) {
      return {
        bets: { main, aceHigh, fortune },
        texts: {
          main: main > 0 ? money(main) : '0',
          aceHigh: aceHigh > 0 ? money(aceHigh) : '0',
          fortune: fortune > 0 ? money(fortune) : '0',
        },
      };
    }
    return {
      bets: { main: 0, aceHigh: 0, fortune: 0 },
      texts: { main: '0', aceHigh: '0', fortune: '0' },
    };
  };

  // MISSISSIPPI STUD STATE & HELPERS
  const currentMsTier = challengeTableTier(MS_TABLE_TIERS.find((t) => t.id === msTierId) || MS_TABLE_TIERS[0]);
  const [msSelectedChip, setMsSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentMsTier.chips[0]));

  useEffect(() => {
    setMsSelectedChip(currentMsTier.chips[0]);
  }, [msTierId]);

  const [msBets, setMsBets] = useState({ ante: 0, bonus3: 0, street3: 0, street4: 0, street5: 0 });
  const [msLastBets, setMsLastBets] = useState({ ante: 0, bonus3: 0 });
  const [msLastBetsByPlayer, setMsLastBetsByPlayer] = useState(/** @type {Record<string, any>} */ ({}));
  const [msInputTexts, setMsInputTexts] = useState({ ante: '0', bonus3: '0' });
  const [msPlayerCards, setMsPlayerCards] = useState(/** @type {any[]} */ ([]));
  const [msCommunityCards, setMsCommunityCards] = useState(/** @type {any[]} */ ([]));
  const [msDealing, setMsDealing] = useState(false);
  const [msCardsRevealed, setMsCardsRevealed] = useState(true);
  const [msResultBanner, setMsResultBanner] = useState(/** @type {any} */ (null));
  const [msError, setMsError] = useState('');
  const [msMpPlayers, setMsMpPlayers] = useState(/** @type {Record<string, any>} */ ({}));
  const msStartBankrollRef = useRef(0);
  const msTimeoutsRef = useRef(/** @type {any[]} */ ([]));
  const msDeckRef = useRef(/** @type {any[]} */ ([]));
  const msCommunityCardsRef = useRef(/** @type {any[]} */ ([]));
  const msMpPlayersRef = useRef(/** @type {Record<string, any>} */ ({}));

  const clearMsTimeouts = () => {
    msTimeoutsRef.current.forEach((id) => clearTimeout(id));
    msTimeoutsRef.current = [];
  };

  const scheduleMs = (fn, ms) => {
    const id = setTimeout(fn, ms);
    msTimeoutsRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      msTimeoutsRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  const drawUniqueMsCard = (deckArr, extraCards = []) => {
    const usedKeys = new Set();
    const register = (c) => {
      if (c && c.rank && c.suit) usedKeys.add(`${c.rank}-${c.suit}`);
    };
    msCommunityCardsRef.current.forEach(register);
    Object.values(msMpPlayersRef.current).forEach((entry) => {
      (entry?.cards || []).forEach(register);
    });
    (extraCards || []).forEach(register);

    while (deckArr.length > 0) {
      const card = deckArr.pop();
      const key = `${card.rank}-${card.suit}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        return card;
      }
    }
    const fallback = create1DeckShoe().find((c) => !usedKeys.has(`${c.rank}-${c.suit}`));
    return fallback || create1DeckShoe()[0];
  };

  const getRestorableMsBets = (prevBets, availBankroll) => {
    const ante = Math.max(0, Math.round(prevBets?.ante || 0));
    const bonus3 = Math.max(0, Math.round(prevBets?.bonus3 || 0));
    if (ante > 0 && ante + bonus3 <= availBankroll) {
      return {
        bets: { ante, bonus3, street3: 0, street4: 0, street5: 0 },
        texts: {
          ante: ante > 0 ? money(ante) : '0',
          bonus3: bonus3 > 0 ? money(bonus3) : '0',
        },
      };
    }
    return {
      bets: { ante: 0, bonus3: 0, street3: 0, street4: 0, street5: 0 },
      texts: { ante: '0', bonus3: '0' },
    };
  };

  // LET IT RIDE STATE & HELPERS
  const currentLirTier = challengeTableTier(LIR_TABLE_TIERS.find((t) => t.id === lirTierId) || LIR_TABLE_TIERS[0]);

  const currentBjTier = challengeTableTier(BJ_TABLE_TIERS.find((t) => t.id === bjTierId) || BJ_TABLE_TIERS[0]);
  const ddmTableRules = ddmRules({ isUnfair, isRigged, isAdvantage });
  const ddmRatio = (r) => (r === 1.5 ? '3:2' : r === 1.2 ? '6:5' : `${r}:1`);
  const currentRouletteTier = challengeTableTier(ROULETTE_TABLE_TIERS.find((t) => t.id === rouletteTierId) || ROULETTE_TABLE_TIERS[0]);
  const currentBaccaratTier = challengeTableTier(BACCARAT_TABLE_TIERS.find((t) => t.id === baccaratTierId) || BACCARAT_TABLE_TIERS[0]);
  const currentSicboTier = challengeTableTier(SICBO_TABLE_TIERS.find((t) => t.id === sicboTierId) || SICBO_TABLE_TIERS[0]);
  const currentKenoTier = challengeTableTier(KENO_TABLE_TIERS.find((t) => t.id === kenoTierId) || KENO_TABLE_TIERS[0]);

  // Every amount displayed at a table is formatted for that table's stake tier.
  const activeTier =
    activeGame === 'roulette' ? currentRouletteTier
    : activeGame === 'baccarat' ? currentBaccaratTier
    : activeGame === 'craps' ? currentCrapsTier
    : activeGame === 'ultimateth' ? currentUthTier
    : activeGame === 'threecard' ? currentTcpTier
    : activeGame === 'videopoker' ? currentVpTier
    : activeGame === 'paigow' ? currentPgTier
    : activeGame === 'mississippistud' ? currentMsTier
    : activeGame === 'sicbo' ? currentSicboTier
    : activeGame === 'keno' ? currentKenoTier
    : activeGame === 'letitride' ? currentLirTier
    : activeGame === 'caribbeanstud' ? currentTcpTier
    : activeGame === 'crazy4poker' ? currentTcpTier
    : activeGame === 'highcardflush' ? currentTcpTier
    : activeGame === 'djwild' ? currentTcpTier
    : activeGame === 'casinowar' ? currentWarTier
    : activeGame === 'blackjackswitch' ? currentBjTier
    : activeGame === 'doubledownmadness' ? currentBjTier
    : currentBjTier;
  const money = (v) => formatBetAmount(v, activeTier.id);
  // Advantage keno runs on 74 numbers; the 75-80 column is unavailable.
  const kenoMaxNumber = isAdvantage ? 74 : 80;
  const [lirSelectedChip, setLirSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentLirTier.chips[0]));

  useEffect(() => {
    setLirSelectedChip(currentLirTier.chips[0]);
  }, [lirTierId]);

  const [lirBets, setLirBets] = useState({ base: 0, bonus3: 0 });
  const [lirLastBets, setLirLastBets] = useState({ base: 0, bonus3: 0 });
  const [lirLastBetsByPlayer, setLirLastBetsByPlayer] = useState(/** @type {Record<string, any>} */ ({}));
  const [lirInputTexts, setLirInputTexts] = useState({ base: '0', bonus3: '0' });
  const [lirPlayerCards, setLirPlayerCards] = useState(/** @type {any[]} */ ([]));
  const [lirCommunityCards, setLirCommunityCards] = useState(/** @type {any[]} */ ([]));
  const [lirSpot1Active, setLirSpot1Active] = useState(true);
  const [lirSpot2Active, setLirSpot2Active] = useState(true);
  const [lirDealing, setLirDealing] = useState(false);
  const [lirCardsRevealed, setLirCardsRevealed] = useState(true);
  const [lirResultBanner, setLirResultBanner] = useState(/** @type {any} */ (null));
  const [lirError, setLirError] = useState('');
  const [lirMpPlayers, setLirMpPlayers] = useState(/** @type {Record<string, any>} */ ({}));
  const lirStartBankrollRef = useRef(0);
  const lirTimeoutsRef = useRef(/** @type {any[]} */ ([]));
  const lirDeckRef = useRef(/** @type {any[]} */ ([]));
  const lirCommunityCardsRef = useRef(/** @type {any[]} */ ([]));
  const lirMpPlayersRef = useRef(/** @type {Record<string, any>} */ ({}));

  const clearLirTimeouts = () => {
    lirTimeoutsRef.current.forEach((id) => clearTimeout(id));
    lirTimeoutsRef.current = [];
  };

  const scheduleLir = (fn, ms) => {
    const id = setTimeout(fn, ms);
    lirTimeoutsRef.current.push(id);
    return id;
  };

  useEffect(() => {
    return () => {
      lirTimeoutsRef.current.forEach((id) => clearTimeout(id));
    };
  }, []);

  const drawUniqueLirCard = (deckArr, extraCards = []) => {
    const usedKeys = new Set();
    const register = (c) => {
      if (c && c.rank && c.suit) usedKeys.add(`${c.rank}-${c.suit}`);
    };
    lirCommunityCardsRef.current.forEach(register);
    Object.values(lirMpPlayersRef.current).forEach((entry) => {
      (entry?.cards || []).forEach(register);
    });
    (extraCards || []).forEach(register);

    while (deckArr.length > 0) {
      const card = deckArr.pop();
      const key = `${card.rank}-${card.suit}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        return card;
      }
    }
    const fallback = create1DeckShoe().find((c) => !usedKeys.has(`${c.rank}-${c.suit}`));
    return fallback || create1DeckShoe()[0];
  };

  const getRestorableLirBets = (prevBets, availBankroll) => {
    const base = Math.max(0, Math.round(prevBets?.base || 0));
    const bonus3 = Math.max(0, Math.round(prevBets?.bonus3 || 0));
    if (base > 0 && base * 3 + bonus3 <= availBankroll) {
      return {
        bets: { base, bonus3 },
        texts: {
          base: base > 0 ? money(base) : '0',
          bonus3: bonus3 > 0 ? money(bonus3) : '0',
        },
      };
    }
    return {
      bets: { base: 0, bonus3: 0 },
      texts: { base: '0', bonus3: '0' },
    };
  };

  const drawUniqueTcpCard = (deckArr, extraCards = []) => {
    const usedKeys = new Set();
    const register = (c) => {
      if (c && c.rank && c.suit) usedKeys.add(`${c.rank}-${c.suit}`);
    };
    tcpDealerCardsRef.current.forEach(register);
    Object.values(tcpMpPlayersRef.current).forEach((entry) => {
      (entry?.cards || []).forEach(register);
    });
    (extraCards || []).forEach(register);

    while (deckArr.length > 0) {
      const card = deckArr.pop();
      const key = `${card.rank}-${card.suit}`;
      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        return card;
      }
    }
    const fallback = create1DeckShoe().find((c) => !usedKeys.has(`${c.rank}-${c.suit}`));
    return fallback || create1DeckShoe()[0];
  };

  const getRestorableTcpBets = (prevBets, availBankroll) => {
    const ante = Math.max(0, Math.round(prevBets?.ante || 0));
    const pairPlus = Math.max(0, Math.round(prevBets?.pairPlus || 0));
    const sixCard = Math.max(0, Math.round(prevBets?.sixCard || 0));
    const needed = ante * 2 + pairPlus + sixCard;
    if ((ante > 0 || pairPlus > 0 || sixCard > 0) && needed <= availBankroll) {
      return {
        bets: { ante, pairPlus, sixCard, play: 0 },
        texts: {
          ante: ante > 0 ? money(ante) : '0',
          pairPlus: pairPlus > 0 ? money(pairPlus) : '0',
          sixCard: sixCard > 0 ? money(sixCard) : '0',
        },
      };
    }
    return {
      bets: { ante: 0, pairPlus: 0, sixCard: 0, play: 0 },
      texts: { ante: '0', pairPlus: '0', sixCard: '0' },
    };
  };

  const getRestorableUthBets = (prevBets, availBankroll) => {
    const ante = Math.max(0, Math.round(prevBets?.ante || 0));
    const blind = ante;
    const trips = Math.max(0, Math.round(prevBets?.trips || 0));
    const totalReq = ante + blind + trips;
    if (ante > 0 && totalReq <= availBankroll) {
      return {
        bets: { ante, blind, trips, play: 0 },
        texts: {
          ante: ante > 0 ? money(ante) : '0',
          blind: blind > 0 ? money(blind) : '0',
          trips: trips > 0 ? money(trips) : '0',
        },
      };
    }
    return {
      bets: { ante: 0, blind: 0, trips: 0, play: 0 },
      texts: { ante: '0', blind: '0', trips: '0' },
    };
  };

  const CRAPS_MAIN_BET_KEYS = new Set([
    'passLine', 'dontPass', 'come', 'dontCome', 'takeOdds', 'layOdds',
    'place2', 'place3', 'place4', 'place5', 'place6', 'place8', 'place9', 'place10', 'place11', 'place12',
  ]);

  const syncCrapsInputTextsFromBets = (betsObj) => {
    const texts = {};
    Object.entries(betsObj || {}).forEach(([k, v]) => {
      if (v > 0) texts[k] = money(v);
    });
    setCrapsInputTexts(texts);
  };

  const getCrapsBetMax = (betKey, lineWager = 0) => {
    const min = currentCrapsTier.minBet;
    if (isCraplessCraps && ['dontPass', 'dontCome', 'layOdds'].includes(betKey)) return 0;
    if (!isCraplessCraps && ['place2', 'place3', 'place11', 'place12'].includes(betKey)) return 0;
    if (['passLine', 'dontPass', 'come', 'dontCome'].includes(betKey)) return min * 100;
    if (['place2', 'place3', 'place4', 'place5', 'place6', 'place8', 'place9', 'place10', 'place11', 'place12'].includes(betKey)) return min * 100;
    if (betKey === 'field') return min * 100;
    if (['propSeven', 'propCraps', 'prop11or3', 'prop2or12', 'horn'].includes(betKey)) return Math.min(currentCrapsTier.maxBet, min * 10);
    if (['hard4', 'hard6', 'hard8', 'hard10'].includes(betKey)) return Math.min(currentCrapsTier.maxBet, min * 10);
    if (['allSmall', 'allTall', 'makeEmAll'].includes(betKey)) return Math.min(currentCrapsTier.maxBet, min * 5);
    if (betKey === 'takeOdds') {
      if (isRigged || !crapsPoint) return 0;
      if (crapsPoint === 2 || crapsPoint === 12) return Math.round(lineWager * 2.5);
      if (crapsPoint === 3 || crapsPoint === 11) return lineWager * 3;
      if (crapsPoint === 4 || crapsPoint === 10) return lineWager * 3;
      if (crapsPoint === 5 || crapsPoint === 9) return lineWager * 4;
      if (crapsPoint === 6 || crapsPoint === 8) return lineWager * 5;
    }
    if (betKey === 'layOdds') {
      if (isRigged || !crapsPoint) return 0;
      if (crapsPoint === 2 || crapsPoint === 12) return lineWager * 36;
      if (crapsPoint === 3 || crapsPoint === 11) return lineWager * 18;
      if (crapsPoint === 4 || crapsPoint === 10) return Math.round(lineWager * 12);
      if (crapsPoint === 5 || crapsPoint === 9) return Math.round(lineWager * 9);
      if (crapsPoint === 6 || crapsPoint === 8) return Math.round(lineWager * 7.2);
    }
    return min * 100;
  };

  /**
   * @param {string} betKey
   * @param {Record<string, number>} [betsObj]
   * @param {number} [bankrollCap]
   */
  const getCrapsBetConstraint = (betKey, betsObj = crapsBets, bankrollCap = bankroll) => {
    const lowChip = currentCrapsTier.chips[0];
    const isLineOrPlace = ['passLine', 'dontPass', 'come', 'dontCome', 'place2', 'place3', 'place4', 'place5', 'place6', 'place8', 'place9', 'place10', 'place11', 'place12'].includes(betKey);
    const step = betKey === 'horn' ? lcm(4, lowChip) : lowChip;
    const minBet = betKey === 'horn' ? step : isLineOrPlace ? currentCrapsTier.minBet : lowChip;
    const lineWager = (betsObj.passLine || 0) + (betsObj.come || 0) + (betsObj.dontPass || 0) + (betsObj.dontCome || 0);
    const maxBet = getCrapsBetMax(betKey, lineWager);
    const otherTotal = Object.entries(betsObj).reduce((s, [k, v]) => (k === betKey ? s : s + (v || 0)), 0);
    const maxBankroll = Math.max(0, bankrollCap - otherTotal);
    return { minBet, maxBet, step, maxBankroll };
  };

  /**
   * @param {Record<string, number>} betsObj
   * @param {number} [bankrollCap]
   */
  const normalizeCrapsBetsMap = (betsObj, bankrollCap = bankroll) => {
    const next = { ...betsObj };
    let runningTotal = 0;
    const orderedKeys = [
      'passLine', 'dontPass', 'come', 'dontCome',
      ...Object.keys(next).filter((k) => !['passLine', 'dontPass', 'come', 'dontCome'].includes(k)),
    ];
    /** @type {Record<string, number>} */
    const cleaned = {};
    orderedKeys.forEach((k) => {
      const val = next[k] || 0;
      if (val <= 0) return;
      const tempObj = { ...cleaned, ...next, [k]: val };
      const c = getCrapsBetConstraint(k, tempObj, bankrollCap);
      const remaining = Math.max(0, bankrollCap - runningTotal);
      const adjusted = adjustBetToConstraints(val, { ...c, maxBankroll: remaining });
      if (adjusted > 0) {
        cleaned[k] = adjusted;
        runningTotal += adjusted;
      }
    });
    return cleaned;
  };

  const handleAddCrapsBet = (betKey, amount) => {
    if (crapsRolling) return;
    if (amount === 'clear' || crapsSelectedChip === 'clear') {
      handleClearCrapsBet(betKey);
      return;
    }
    const constraint = getCrapsBetConstraint(betKey, crapsBets, bankroll);
    if (constraint.maxBet <= 0 || constraint.maxBankroll <= 0) return;

    const currentBet = crapsBets[betKey] || 0;
    let targetRaw;
    if (amount === 'max' || crapsSelectedChip === 'max') {
      targetRaw = Math.min(constraint.maxBet, constraint.maxBankroll);
    } else {
      let addAmt = Number(amount) || 0;
      if (betKey === 'horn') {
        addAmt = Math.max(constraint.step, Math.ceil(addAmt / constraint.step) * constraint.step);
      }
      targetRaw = currentBet + addAmt;
    }

    const newBet = adjustBetToConstraints(targetRaw, constraint);
    if (newBet <= 0) return;

    setCrapsBets((prev) => ({
      ...prev,
      [betKey]: newBet,
    }));
    setCrapsInputTexts((prev) => ({ ...prev, [betKey]: money(newBet) }));
    setCrapsError('');
  };

  const handleCrapsInputChange = (betKey, text) => {
    if (crapsRolling) return;
    const rawVal = parseBetInput(text);
    const constraint = getCrapsBetConstraint(betKey, crapsBets, bankroll);
    const capped = Math.min(Math.max(0, rawVal), constraint.maxBet, constraint.maxBankroll);
    setCrapsInputTexts((prev) => ({ ...prev, [betKey]: text }));
    setCrapsBets((prev) => {
      const copy = { ...prev };
      if (capped > 0) copy[betKey] = capped;
      else delete copy[betKey];
      return copy;
    });
    setCrapsError('');
  };

  const handleCrapsInputBlur = (betKey) => {
    if (crapsRolling) return;
    const rawText = crapsInputTexts[betKey];
    const rawVal = rawText !== undefined ? parseBetInput(rawText) : (crapsBets[betKey] || 0);
    if (rawVal <= 0) {
      handleClearCrapsBet(betKey);
      return;
    }
    const constraint = getCrapsBetConstraint(betKey, crapsBets, bankroll);
    const adjusted = adjustBetToConstraints(rawVal, constraint);
    setCrapsBets((prev) => {
      const copy = { ...prev };
      if (adjusted > 0) copy[betKey] = adjusted;
      else delete copy[betKey];
      return copy;
    });
    setCrapsInputTexts((prev) => ({ ...prev, [betKey]: adjusted > 0 ? money(adjusted) : '' }));
  };

  const handleClearCrapsBet = (betKey) => {
    if (crapsRolling) return;
    setCrapsBets((prev) => {
      const copy = { ...prev };
      delete copy[betKey];
      return copy;
    });
    setCrapsInputTexts((prev) => {
      const copy = { ...prev };
      delete copy[betKey];
      return copy;
    });
    setCrapsError('');
  };

  const handleClearSingleRollBets = () => {
    if (crapsRolling) return;
    const singleRollKeys = ['field', 'propSeven', 'propCraps', 'prop11or3', 'prop2or12', 'horn'];
    setCrapsBets((prev) => {
      const copy = { ...prev };
      singleRollKeys.forEach((k) => delete copy[k]);
      return copy;
    });
    setCrapsInputTexts((prev) => {
      const copy = { ...prev };
      singleRollKeys.forEach((k) => delete copy[k]);
      return copy;
    });
  };

  const handleClearAllCrapsBets = () => {
    if (crapsRolling) return;
    setCrapsBets({});
    setCrapsInputTexts({});
  };

  const handleRebetCraps = () => {
    if (crapsRolling) return;
    if (isMultiplayer && mpStage === 'wager' && mpCrapsBettingMode !== 'editing_player') return;
    const entries = Object.entries(crapsLastBets || {}).filter(([, v]) => v > 0);
    if (entries.length === 0) return;
    const totalLast = entries.reduce((s, [, v]) => s + v, 0);
    if (totalLast > bankroll) {
      setCrapsError('Insufficient bankroll for Same Bet.');
      return;
    }
    const normalized = normalizeCrapsBetsMap(crapsLastBets, bankroll);
    setCrapsBets(normalized);
    syncCrapsInputTextsFromBets(normalized);
    setCrapsError('');
  };

  const evaluateCrapsPlayerBets = (pBets, { sum, isHard, pointBeforeRoll, isUnfairMode, isRiggedMode = false, isAdvantageMode = false, nextHitsTracker }) => {
    let mainNet = 0;
    let sideNet = 0;
    const nextBets = { ...pBets };
    const outcomeNotes = [];

    if (pointBeforeRoll === null) {
      if (isRiggedMode) {
        if (sum === 11) {
          if (pBets.passLine > 0) {
            mainNet += pBets.passLine;
            outcomeNotes.push(`Pass Line Win (11) +${money(pBets.passLine)}`);
          }
          if (pBets.dontPass > 0) {
            mainNet -= pBets.dontPass;
            outcomeNotes.push(`Don't Pass Loss (11) -${money(pBets.dontPass)}`);
            delete nextBets.dontPass;
          }
        } else if (sum === 7) {
          if (pBets.passLine > 0) {
            mainNet -= pBets.passLine;
            outcomeNotes.push(`Pass Line Loss (7) -${money(pBets.passLine)}`);
            delete nextBets.passLine;
          }
          if (pBets.dontPass > 0) {
            mainNet -= pBets.dontPass;
            outcomeNotes.push(`Don't Pass Loss (7) -${money(pBets.dontPass)}`);
            delete nextBets.dontPass;
          }
        } else if (sum === 2 || sum === 3) {
          if (pBets.passLine > 0) {
            mainNet -= pBets.passLine;
            outcomeNotes.push(`Pass Line Loss (Craps ${sum}) -${money(pBets.passLine)}`);
            delete nextBets.passLine;
          }
          if (pBets.dontPass > 0) {
            mainNet += pBets.dontPass;
            outcomeNotes.push(`Don't Pass Win (2/3) +${money(pBets.dontPass)}`);
          }
        } else if (sum === 12) {
          if (pBets.passLine > 0) {
            mainNet -= pBets.passLine;
            outcomeNotes.push(`Pass Line Loss (Craps 12) -${money(pBets.passLine)}`);
            delete nextBets.passLine;
          }
          if (pBets.dontPass > 0) {
            outcomeNotes.push(`Don't Pass Push (Bar 12)`);
          }
        }
      } else if (isUnfairMode) {
        if (sum === 7) {
          if (pBets.passLine > 0) {
            mainNet += pBets.passLine;
            outcomeNotes.push(`Pass Line Win (7) +${money(pBets.passLine)}`);
          }
          if (pBets.dontPass > 0) {
            mainNet -= pBets.dontPass;
            outcomeNotes.push(`Don't Pass Loss (7) -${money(pBets.dontPass)}`);
            delete nextBets.dontPass;
          }
        }
      } else {
        if (sum === 7) {
          if (pBets.passLine > 0) {
            mainNet += pBets.passLine;
            outcomeNotes.push(`Pass Line Win (7) +${money(pBets.passLine)}`);
          }
          if (pBets.dontPass > 0) {
            mainNet -= pBets.dontPass;
            outcomeNotes.push(`Don't Pass Loss (7) -${money(pBets.dontPass)}`);
            delete nextBets.dontPass;
          }
        } else if (sum === 11) {
          if (pBets.passLine > 0) {
            mainNet += pBets.passLine;
            outcomeNotes.push(`Pass Line Win (11) +${money(pBets.passLine)}`);
          }
          if (pBets.dontPass > 0) {
            if (isAdvantageMode) {
              outcomeNotes.push(`Don't Pass Push (11)`);
            } else {
              mainNet -= pBets.dontPass;
              outcomeNotes.push(`Don't Pass Loss (11) -${money(pBets.dontPass)}`);
              delete nextBets.dontPass;
            }
          }
        } else if (sum === 2) {
          if (pBets.passLine > 0) {
            if (isAdvantageMode) {
              outcomeNotes.push(`Pass Line Push (2)`);
            } else {
              mainNet -= pBets.passLine;
              outcomeNotes.push(`Pass Line Loss (Craps 2) -${money(pBets.passLine)}`);
              delete nextBets.passLine;
            }
          }
          if (pBets.dontPass > 0) {
            mainNet += pBets.dontPass;
            outcomeNotes.push(`Don't Pass Win (2) +${money(pBets.dontPass)}`);
          }
        } else if (sum === 3) {
          if (pBets.passLine > 0) {
            mainNet -= pBets.passLine;
            outcomeNotes.push(`Pass Line Loss (Craps 3) -${money(pBets.passLine)}`);
            delete nextBets.passLine;
          }
          if (pBets.dontPass > 0) {
            mainNet += pBets.dontPass;
            outcomeNotes.push(`Don't Pass Win (3) +${money(pBets.dontPass)}`);
          }
        } else if (sum === 12) {
          if (pBets.passLine > 0) {
            mainNet -= pBets.passLine;
            outcomeNotes.push(`Pass Line Loss (Craps 12) -${money(pBets.passLine)}`);
            delete nextBets.passLine;
          }
          if (pBets.dontPass > 0) {
            outcomeNotes.push(`Don't Pass Push (Bar 12)`);
          }
        }
      }
    } else {
      if (sum === pointBeforeRoll) {
        if (pBets.passLine > 0) {
          mainNet += pBets.passLine;
          outcomeNotes.push(`Pass Line Point Hit! +${money(pBets.passLine)}`);
        }
        if (pBets.takeOdds > 0) {
          let mult = 1;
          if (pointBeforeRoll === 2 || pointBeforeRoll === 12) mult = 6;
          else if (pointBeforeRoll === 3 || pointBeforeRoll === 11) mult = 3;
          else if (pointBeforeRoll === 4 || pointBeforeRoll === 10) mult = 2;
          else if (pointBeforeRoll === 5 || pointBeforeRoll === 9) mult = 1.5;
          else if (pointBeforeRoll === 6 || pointBeforeRoll === 8) mult = 1.2;
          const profit = Math.round(pBets.takeOdds * mult);
          mainNet += profit;
          outcomeNotes.push(`Take Odds Win +${money(profit)}`);
          delete nextBets.takeOdds;
        }
        if (pBets.dontPass > 0) {
          mainNet -= pBets.dontPass;
          outcomeNotes.push(`Don't Pass Loss -${money(pBets.dontPass)}`);
          delete nextBets.dontPass;
        }
        if (pBets.layOdds > 0) {
          mainNet -= pBets.layOdds;
          outcomeNotes.push(`Lay Odds Loss -${money(pBets.layOdds)}`);
          delete nextBets.layOdds;
        }
      } else if (sum === 7) {
        if (pBets.passLine > 0) {
          mainNet -= pBets.passLine;
          outcomeNotes.push(`Pass Line Loss (7-Out) -${money(pBets.passLine)}`);
          delete nextBets.passLine;
        }
        if (pBets.takeOdds > 0) {
          mainNet -= pBets.takeOdds;
          outcomeNotes.push(`Take Odds Loss -${money(pBets.takeOdds)}`);
          delete nextBets.takeOdds;
        }
        if (pBets.dontPass > 0) {
          mainNet += pBets.dontPass;
          outcomeNotes.push(`Don't Pass Win (7-Out) +${money(pBets.dontPass)}`);
        }
        if (pBets.layOdds > 0) {
          let mult = 0.5;
          if (pointBeforeRoll === 2 || pointBeforeRoll === 12) mult = 1 / 6;
          else if (pointBeforeRoll === 3 || pointBeforeRoll === 11) mult = 1 / 3;
          else if (pointBeforeRoll === 4 || pointBeforeRoll === 10) mult = 0.5;
          else if (pointBeforeRoll === 5 || pointBeforeRoll === 9) mult = 2 / 3;
          else if (pointBeforeRoll === 6 || pointBeforeRoll === 8) mult = 5 / 6;
          const profit = Math.round(pBets.layOdds * mult);
          mainNet += profit;
          outcomeNotes.push(`Lay Odds Win +${money(profit)}`);
          delete nextBets.layOdds;
        }
        ['place2', 'place3', 'place4', 'place5', 'place6', 'place8', 'place9', 'place10', 'place11', 'place12'].forEach((pKey) => {
          if (pBets[pKey] > 0) {
            mainNet -= pBets[pKey];
            outcomeNotes.push(`Place ${pKey.replace('place', '')} Loss -${money(pBets[pKey])}`);
            delete nextBets[pKey];
          }
        });
        ['hard4', 'hard6', 'hard8', 'hard10'].forEach((hKey) => {
          if (pBets[hKey] > 0) {
            sideNet -= pBets[hKey];
            outcomeNotes.push(`${CRAPS_BET_NAMES[hKey] || hKey} Loss -${money(pBets[hKey])}`);
            delete nextBets[hKey];
          }
        });
        if (pBets.allSmall > 0) {
          sideNet -= pBets.allSmall;
          outcomeNotes.push(`All Small Loss -${money(pBets.allSmall)}`);
          delete nextBets.allSmall;
        }
        if (pBets.allTall > 0) {
          sideNet -= pBets.allTall;
          outcomeNotes.push(`All Tall Loss -${money(pBets.allTall)}`);
          delete nextBets.allTall;
        }
        if (pBets.makeEmAll > 0) {
          sideNet -= pBets.makeEmAll;
          outcomeNotes.push(`Make 'Em All Loss -${money(pBets.makeEmAll)}`);
          delete nextBets.makeEmAll;
        }
      }
    }

    if (pBets.come > 0) {
      if (sum === 7 || sum === 11) {
        mainNet += pBets.come;
        outcomeNotes.push(`Come Win +${money(pBets.come)}`);
      } else if (sum === 2 || sum === 3 || sum === 12) {
        mainNet -= pBets.come;
        outcomeNotes.push(`Come Loss -${money(pBets.come)}`);
        delete nextBets.come;
      }
    }
    if (pBets.dontCome > 0) {
      if (sum === 2 || sum === 3) {
        mainNet += pBets.dontCome;
        outcomeNotes.push(`Don't Come Win +${money(pBets.dontCome)}`);
      } else if (sum === 12) {
        outcomeNotes.push(`Don't Come Push (12)`);
      } else if (sum === 7 || sum === 11) {
        mainNet -= pBets.dontCome;
        outcomeNotes.push(`Don't Come Loss -${money(pBets.dontCome)}`);
        delete nextBets.dontCome;
      }
    }

    // Place bets
    if (sum !== 7) {
      const placeKey = `place${sum}`;
      if (pBets[placeKey] > 0) {
        let odds = 1;
        if (sum === 2 || sum === 12) odds = 11 / 2;
        else if (sum === 3 || sum === 11) odds = 11 / 4;
        else if (sum === 4 || sum === 10) odds = 9 / 5;
        else if (sum === 5 || sum === 9) odds = 7 / 5;
        else if (sum === 6 || sum === 8) odds = 7 / 6;
        const profit = Math.round(pBets[placeKey] * odds);
        mainNet += profit;
        outcomeNotes.push(`Place ${sum} Hit! +${money(profit)}`);
      }
    }

    // Hardways
    if (sum !== 7) {
      if (sum === 4 && pBets.hard4 > 0) {
        if (isHard) {
          const profit = Math.round(pBets.hard4 * 7);
          sideNet += profit;
          outcomeNotes.push(`Hard 4 Hit! +${money(profit)}`);
        } else {
          sideNet -= pBets.hard4;
          outcomeNotes.push(`Hard 4 Loss -${money(pBets.hard4)}`);
          delete nextBets.hard4;
        }
      }
      if (sum === 6 && pBets.hard6 > 0) {
        if (isHard) {
          const profit = Math.round(pBets.hard6 * 9);
          sideNet += profit;
          outcomeNotes.push(`Hard 6 Hit! +${money(profit)}`);
        } else {
          sideNet -= pBets.hard6;
          outcomeNotes.push(`Hard 6 Loss -${money(pBets.hard6)}`);
          delete nextBets.hard6;
        }
      }
      if (sum === 8 && pBets.hard8 > 0) {
        if (isHard) {
          const profit = Math.round(pBets.hard8 * 9);
          sideNet += profit;
          outcomeNotes.push(`Hard 8 Hit! +${money(profit)}`);
        } else {
          sideNet -= pBets.hard8;
          outcomeNotes.push(`Hard 8 Loss -${money(pBets.hard8)}`);
          delete nextBets.hard8;
        }
      }
      if (sum === 10 && pBets.hard10 > 0) {
        if (isHard) {
          const profit = Math.round(pBets.hard10 * 7);
          sideNet += profit;
          outcomeNotes.push(`Hard 10 Hit! +${money(profit)}`);
        } else {
          sideNet -= pBets.hard10;
          outcomeNotes.push(`Hard 10 Loss -${money(pBets.hard10)}`);
          delete nextBets.hard10;
        }
      }
    }

    // Bonus bets
    const smalls = [2, 3, 4, 5, 6];
    const talls = [8, 9, 10, 11, 12];
    const hasAllSmall = smalls.every((n) => nextHitsTracker.has(n));
    const hasAllTall = talls.every((n) => nextHitsTracker.has(n));

    if (pBets.allSmall > 0 && hasAllSmall) {
      const profit = Math.round(pBets.allSmall * 30);
      sideNet += profit;
      outcomeNotes.push(`ALL SMALL HIT (30:1)! +${money(profit)}`);
      delete nextBets.allSmall;
    }
    if (pBets.allTall > 0 && hasAllTall) {
      const profit = Math.round(pBets.allTall * 30);
      sideNet += profit;
      outcomeNotes.push(`ALL TALL HIT (30:1)! +${money(profit)}`);
      delete nextBets.allTall;
    }
    if (pBets.makeEmAll > 0 && hasAllSmall && hasAllTall) {
      const profit = Math.round(pBets.makeEmAll * 150);
      sideNet += profit;
      outcomeNotes.push(`MAKE 'EM ALL HIT (150:1)! +${money(profit)}`);
      delete nextBets.makeEmAll;
    }

    // Report a completed All Small / All Tall sequence so the caller can reset
    // the table tracker once every player has been settled.
    const bonusTrackerComplete = hasAllSmall || hasAllTall;

    // Single-roll bets cleared
    if (pBets.field > 0) {
      if ([3, 4, 9, 10, 11].includes(sum)) {
        const profit = Math.round(pBets.field * 1);
        sideNet += profit;
        outcomeNotes.push(`Field Win (1:1) +${money(profit)}`);
      } else if (sum === 2) {
        const profit = Math.round(pBets.field * 2);
        sideNet += profit;
        outcomeNotes.push(`Field Win (2:1) +${money(profit)}`);
      } else if (sum === 12) {
        const fieldMult = isUnfairMode ? 2 : 3;
        const profit = Math.round(pBets.field * fieldMult);
        sideNet += profit;
        outcomeNotes.push(`Field Win (${fieldMult}:1) +${money(profit)}`);
      } else {
        sideNet -= pBets.field;
        outcomeNotes.push(`Field Loss -${money(pBets.field)}`);
      }
      delete nextBets.field;
    }

    if (pBets.propSeven > 0) {
      if (sum === 7) {
        const profit = Math.round(pBets.propSeven * 4);
        sideNet += profit;
        outcomeNotes.push(`Any 7 Hit (4:1) +${money(profit)}`);
      } else {
        sideNet -= pBets.propSeven;
        outcomeNotes.push(`Any 7 Loss -${money(pBets.propSeven)}`);
      }
      delete nextBets.propSeven;
    }
    if (pBets.propCraps > 0) {
      if ([2, 3, 12].includes(sum)) {
        const profit = Math.round(pBets.propCraps * 7);
        sideNet += profit;
        outcomeNotes.push(`Any Craps Hit (7:1) +${money(profit)}`);
      } else {
        sideNet -= pBets.propCraps;
        outcomeNotes.push(`Any Craps Loss -${money(pBets.propCraps)}`);
      }
      delete nextBets.propCraps;
    }
    if (pBets.prop11or3 > 0) {
      if (sum === 11 || sum === 3) {
        const profit = Math.round(pBets.prop11or3 * 15);
        sideNet += profit;
        outcomeNotes.push(`11 / 3 Hit (15:1) +${money(profit)}`);
      } else {
        sideNet -= pBets.prop11or3;
        outcomeNotes.push(`11 / 3 Loss -${money(pBets.prop11or3)}`);
      }
      delete nextBets.prop11or3;
    }
    if (pBets.prop2or12 > 0) {
      if (sum === 2 || sum === 12) {
        const profit = Math.round(pBets.prop2or12 * 30);
        sideNet += profit;
        outcomeNotes.push(`2 / 12 Hit (30:1) +${money(profit)}`);
      } else {
        sideNet -= pBets.prop2or12;
        outcomeNotes.push(`2 / 12 Loss -${money(pBets.prop2or12)}`);
      }
      delete nextBets.prop2or12;
    }

    if (pBets.horn > 0) {
      const splitWager = pBets.horn / 4;
      if (sum === 2 || sum === 12) {
        const totalRet = Math.round(splitWager * 31);
        const netWin = Math.round(totalRet - pBets.horn);
        sideNet += netWin;
        outcomeNotes.push(`Horn Hit ${sum} ${netWin >= 0 ? `+${money(netWin)}` : `-${money(Math.abs(netWin))}`}`);
      } else if (sum === 3 || sum === 11) {
        const totalRet = Math.round(splitWager * 16);
        const netWin = Math.round(totalRet - pBets.horn);
        sideNet += netWin;
        outcomeNotes.push(`Horn Hit ${sum} ${netWin >= 0 ? `+${money(netWin)}` : `-${money(Math.abs(netWin))}`}`);
      } else {
        sideNet -= pBets.horn;
        outcomeNotes.push(`Horn Bet Loss -${money(pBets.horn)}`);
      }
      delete nextBets.horn;
    }

    const totalBet = Object.values(pBets).reduce((s, v) => s + (v || 0), 0);
    mainNet = Math.round(mainNet);
    sideNet = Math.round(sideNet);
    const netProfit = Math.round(mainNet + sideNet);
    const returns = Math.round(totalBet + netProfit);

    return { returns, nextBets, outcomeNotes, mainNet, sideNet, netProfit, bonusTrackerComplete };
  };

  const handleSaveCurrentCrapsPlayerBets = () => {
    if (crapsRolling) return;
    if (isMultiplayer && currentMpBettor) {
      const normalized = normalizeCrapsBetsMap(crapsBets, currentMpBettor.bankroll);
      setCrapsBets(normalized);
      syncCrapsInputTextsFromBets(normalized);
      setMpWagersPerPlayer((prev) => ({
        ...prev,
        [currentMpBettor.id]: normalized,
      }));
      setMpCrapsBettingMode('select_player');
    }
  };

  const handleRollCraps = () => {
    if (crapsRolling) return;

    if (isMultiplayer && mpStage === 'wager') {
      if (mpCrapsBettingMode !== 'editing_player') return;
      handleSaveCurrentCrapsPlayerBets();
      return;
    }

    const activeSoloBets = isMultiplayer ? crapsBets : normalizeCrapsBetsMap(crapsBets, bankroll);
    if (!isMultiplayer) {
      setCrapsBets(activeSoloBets);
      syncCrapsInputTextsFromBets(activeSoloBets);
    }

    const overallTotalBets = isMultiplayer
      ? activeBettors.reduce((sum, p) => sum + Object.values(mpWagersPerPlayer[p.id] || {}).reduce((s, v) => s + v, 0), 0)
      : Object.values(activeSoloBets).reduce((s, v) => s + v, 0);

    if (overallTotalBets < currentCrapsTier.minBet) {
      setCrapsError(`Minimum table wager is ${money(currentCrapsTier.minBet)}`);
      return;
    }
    if (!isMultiplayer && overallTotalBets > bankroll) {
      setCrapsError('Total wagers exceed bankroll.');
      return;
    }

    if (!isMultiplayer) {
      setCrapsLastBets({ ...activeSoloBets });
    }
    setCrapsError('');
    setCrapsRolling(true);
    setCrapsResultBanner(null);

    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const sum = d1 + d2;
    const isHard = d1 === d2;

    const rollInterval = setInterval(() => {
      setCrapsLastDice([
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ]);
    }, 45);

    setTimeout(() => {
      clearInterval(rollInterval);
      setCrapsLastDice([d1, d2]);
      setCrapsHistory((prev) => [{ sum, d1, d2, point: crapsPoint }, ...prev].slice(0, 18));

      setCrapsRolling(false);

      if (sum === 7) {
        setCrapsShooterStreak(0);
      } else {
        setCrapsShooterStreak((prev) => prev + 1);
      }

      const nextHitsTracker = new Set(crapsHitsTracker);
      if (crapsBonusBetLive && sum !== 7 && sum >= 2 && sum <= 12) {
        nextHitsTracker.add(sum);
        setCrapsHitsTracker(nextHitsTracker);
      }

      // Compute table-wide Point & Pass/Don't Pass Trend counters once per roll
      let newPoint = crapsPoint;
      const tableNotes = [];
      if (crapsPoint === null) {
        if (isRigged) {
          if (sum === 11) {
            setCrapsPassHits((prev) => prev + 1);
          } else if (sum === 2 || sum === 3) {
            setCrapsDontPassHits((prev) => prev + 1);
          } else if (sum !== 7 && sum !== 12) {
            newPoint = sum;
            tableNotes.push(`Point Established: ${sum}`);
          }
        } else if (isCraplessCraps) {
          if (sum === 7) {
            setCrapsPassHits((prev) => prev + 1);
          } else {
            newPoint = sum;
            tableNotes.push(`Point Established: ${sum}`);
          }
        } else {
          if (sum === 7 || sum === 11) {
            setCrapsPassHits((prev) => prev + 1);
          } else if (sum === 2 || sum === 3) {
            setCrapsDontPassHits((prev) => prev + 1);
          } else if (sum !== 12) {
            newPoint = sum;
            tableNotes.push(`Point Established: ${sum}`);
          }
        }
      } else {
        if (sum === crapsPoint) {
          setCrapsPassHits((prev) => prev + 1);
          newPoint = null;
        } else if (sum === 7) {
          setCrapsDontPassHits((prev) => prev + 1);
          nextHitsTracker.clear();
          setCrapsHitsTracker(new Set());
          newPoint = null;
        }
      }

      if (isMultiplayer) {
        let totalPlayersNet = 0;
        let totalPlayersMainNet = 0;
        let totalPlayersSideNet = 0;
        const nextMpWagers = {};
        const combinedNotes = [...tableNotes];
        const playerProfitsById = {};
        let bonusTrackerComplete = false;

        activeBettors.forEach((p) => {
          const pBetsObj = mpWagersPerPlayer[p.id] || {};
          const pTotal = Object.values(pBetsObj).reduce((s, v) => s + v, 0);
          if (pTotal <= 0) {
            nextMpWagers[p.id] = {};
            playerProfitsById[p.id] = { netProfit: 0, mainNet: 0, sideNet: 0 };
            return;
          }
          const res = evaluateCrapsPlayerBets(pBetsObj, {
            sum,
            isHard,
            pointBeforeRoll: crapsPoint,
            isUnfairMode: isUnfair,
            isRiggedMode: isRigged,
            isAdvantageMode: isAdvantage,
            nextHitsTracker,
          });
          totalPlayersNet += res.netProfit;
          totalPlayersMainNet += res.mainNet;
          totalPlayersSideNet += res.sideNet;
          if (res.bonusTrackerComplete) bonusTrackerComplete = true;
          playerProfitsById[p.id] = { netProfit: res.netProfit, mainNet: res.mainNet, sideNet: res.sideNet };

          // Ensure surviving persistent bets don't exceed player's new bankroll
          const newBalEst = Math.max(0, p.bankroll + res.netProfit);
          const nextPersistentSum = Object.values(res.nextBets).reduce((s, v) => s + v, 0);
          nextMpWagers[p.id] = nextPersistentSum <= newBalEst ? res.nextBets : {};

          if (res.outcomeNotes.length > 0) {
            combinedNotes.push(`${p.name}: ${res.outcomeNotes.join(', ')}`);
          } else {
            combinedNotes.push(`${p.name}: Bets stay working`);
          }
        });

        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId && s.mode === 'friends') {
              let dealerChange = 0;
              const updatedPlayers = (s.players || []).map((p) => {
                if (Object.prototype.hasOwnProperty.call(playerProfitsById, p.id)) {
                  const { netProfit: netP, mainNet: mNet, sideNet: sNet } = playerProfitsById[p.id];
                  const newBal = Math.max(0, p.bankroll + netP);
                  dealerChange -= netP;
                  const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                  return {
                    ...p,
                    bankroll: newBal,
                    roundsPlayed: (p.roundsPlayed || 0) + 1,
                    biggestWin: Math.max(p.biggestWin || 0, netP > 0 ? netP : 0),
                    biggestLoss: Math.max(p.biggestLoss || 0, netP < 0 ? Math.abs(netP) : 0),
                    peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                    gameStats: addGameStatDelta(p.gameStats, 'craps', mNet, sNet, 1),
                    chipHistory: [...pHist, newBal].slice(-200),
                    status: newBal <= 0 ? 'completed' : p.status || 'active',
                  };
                }
                return p;
              });

              let finalPlayers = updatedPlayers;
              if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
                finalPlayers = updatedPlayers.map((p) => {
                  if (p.name === s.assignedDealer) {
                    const newBal = Math.max(0, p.bankroll + dealerChange);
                    const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                    return {
                      ...p,
                      bankroll: newBal,
                      roundsPlayed: (p.roundsPlayed || 0) + 1,
                      biggestWin: Math.max(p.biggestWin || 0, dealerChange > 0 ? dealerChange : 0),
                      biggestLoss: Math.max(p.biggestLoss || 0, dealerChange < 0 ? Math.abs(dealerChange) : 0),
                      peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                      gameStats: addGameStatDelta(p.gameStats, 'craps', -totalPlayersMainNet, -totalPlayersSideNet, 1),
                      chipHistory: [...dHist, newBal].slice(-200),
                    };
                  }
                  return p;
                });
              }

              const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
              const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

              return {
                ...s,
                players: finalPlayers,
                roundsPlayed: (s.roundsPlayed || 0) + 1,
                gameStats: addGameStatDelta(s.gameStats, 'craps', totalPlayersMainNet, totalPlayersSideNet, 1),
                chipHistory: [...sessHist, totalGroupChips].slice(-400),
                lastPlayed: Date.now(),
              };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });

        if (bonusTrackerComplete) {
          nextHitsTracker.clear();
          setCrapsHitsTracker(new Set());
        }
        setMpWagersPerPlayer(nextMpWagers);
        setCrapsPoint(newPoint);
        setCrapsBets({});
        setCrapsInputTexts({});
        setCrapsResultBanner({ sum, d1, d2, netProfit: totalPlayersNet, notes: combinedNotes });

        // Pause briefly so players can see the landed dice and result banner on the table before switching to bet selection
        setTimeout(() => {
          setMpStage('wager');
          setMpCrapsBettingMode('select_player');
        }, 2200);
      } else {
        const res = evaluateCrapsPlayerBets(activeSoloBets, {
          sum,
          isHard,
          pointBeforeRoll: crapsPoint,
          isUnfairMode: isUnfair,
          isRiggedMode: isRigged,
          isAdvantageMode: isAdvantage,
          nextHitsTracker,
        });
        const netProfit = res.netProfit;
        if (res.bonusTrackerComplete) {
          nextHitsTracker.clear();
          setCrapsHitsTracker(new Set());
        }
        const newBal = Math.max(0, bankroll + netProfit);
        const nextPersistentSum = Object.values(res.nextBets).reduce((s, v) => s + v, 0);
        const survivingBets = nextPersistentSum <= newBal ? res.nextBets : {};
        const survivingBetSum = Object.values(survivingBets).reduce((s, v) => s + v, 0);
        // CHALLENGES: point cycles, come-out 7/11 and the ordered dice combo
        {
          const passLineActive = (activeSoloBets.passLine || 0) > 0;
          const madePoint = crapsPoint !== null && sum === crapsPoint;
          const placeBetCount = Object.keys(activeSoloBets).filter((k) => k.startsWith('place') && activeSoloBets[k] > 0).length;
          const wonLineOrPlace = (res.outcomeNotes || []).some(
            (n) => n.includes('Pass Line Win') || n.includes('Come Win') || (n.includes('Place ') && n.includes('Hit!')),
          );
          recordChallenge(recordCrapsPointRoll, { pointBefore: crapsPoint, sum, passLineActive, madePoint });
          recordChallenge(recordCrapsComboRoll, { d1, d2, wonLineOrPlace, placeBetCount, pointBefore: crapsPoint });
        }
        updateSessionStats(netProfit, newBal, {
          checkBust: survivingBetSum === 0,
          incrementRound: true,
          mainNetDelta: res.mainNet,
          sideNetDelta: res.sideNet,
          gameKey: 'craps',
        });

        setCrapsPoint(newPoint);
        setCrapsBets(survivingBets);
        syncCrapsInputTextsFromBets(survivingBets);
        setCrapsResultBanner({
          sum,
          d1,
          d2,
          netProfit,
          notes: [...tableNotes, ...res.outcomeNotes],
        });
      }
    }, 900);
  };

  // ==========================================
  // ULTIMATE TEXAS HOLD 'EM HANDLERS
  // ==========================================
  const evaluateUthHandOutcome = ({ pCards, dCards, commCards, bets, isFold, isUnfairMode, isRiggedMode = false }) => {
    const pHand = evaluate7CardPokerHand([...pCards, ...commCards]);
    const dHand = evaluate7CardPokerHand([...dCards, ...commCards]);
    const dealerQualifies = isRiggedMode
      ? (dHand.category >= 2 || (dHand.category === 1 && (dHand.tie?.[0] || 0) >= 4))
      : dHand.category >= 1; // Pair or better (Pair of 4s+ in Rigged)

    const anteWager = bets.ante || 0;
    const blindWager = bets.blind || 0;
    const tripsWager = bets.trips || 0;
    const playWager = bets.play || 0;
    const notes = [];

    // Trips Bet Evaluation (Always pays on player's hand regardless of dealer or fold)
    let tripsWin = 0;
    let tripsReturn = 0;
    if (tripsWager > 0) {
      if (pHand.category === 9) tripsWin = tripsWager * 50;
      else if (pHand.category === 8) tripsWin = tripsWager * 40;
      else if (pHand.category === 7) tripsWin = tripsWager * 30;
      else if (pHand.category === 6) tripsWin = tripsWager * 8;
      else if (pHand.category === 5) tripsWin = tripsWager * (isRiggedMode ? 5 : isUnfairMode ? 6 : 7);
      else if (pHand.category === 4) tripsWin = tripsWager * (isRiggedMode ? 4 : isUnfairMode ? 5 : 4);
      else if (pHand.category === 3) tripsWin = tripsWager * (isRiggedMode ? 2 : 3);

      if (tripsWin > 0) {
        tripsWin = Math.round(tripsWin);
        tripsReturn = Math.round(tripsWager + tripsWin);
        notes.push(`Trips (${pHand.name}): +${money(tripsWin)}`);
      } else {
        notes.push(`Trips: -${money(tripsWager)}`);
      }
    }

    let mainReturns = 0;
    let summaryText = '';
    const qualifyNote = dealerQualifies
      ? `Dealer: ${dHand.name}`
      : `Dealer: ${dHand.name} (No Qualify)`;

    if (isFold) {
      notes.push(`Folded: Ante (-${money(anteWager)}) & Blind (-${money(blindWager)})`);
      summaryText = 'FOLDED';
    } else {
      const pScore = pHand.score;
      const dScore = dHand.score;

      if (pScore > dScore) {
        mainReturns += playWager * 2;
        notes.push(`Play: +${money(playWager)}`);

        if (dealerQualifies) {
          mainReturns += anteWager * 2;
          notes.push(`Ante: +${money(anteWager)}`);
        } else {
          mainReturns += anteWager;
          notes.push('Ante: Push');
        }

        if (pHand.category >= (isRiggedMode ? 5 : 4)) {
          let mult = 1;
          if (pHand.category === 9) mult = isRiggedMode ? 100 : 500;
          else if (pHand.category === 8) mult = isRiggedMode ? 25 : 50;
          else if (pHand.category === 7) mult = 10;
          else if (pHand.category === 6) mult = isRiggedMode ? 2 : 3;
          else if (pHand.category === 5) mult = isRiggedMode ? 1 : 1.5;
          else if (pHand.category === 4) mult = 1;
          const blindWin = Math.round(blindWager * mult);
          mainReturns += blindWager + blindWin;
          notes.push(`Blind (${pHand.name}): +${money(blindWin)}`);
        } else {
          mainReturns += blindWager;
          notes.push('Blind: Push');
        }

        summaryText = 'WIN';
      } else if (pScore === dScore) {
        mainReturns += playWager + anteWager + blindWager;
        notes.push('Ante, Blind & Play: Push');
        summaryText = 'PUSH';
      } else {
        notes.push(`Play: -${money(playWager)}`);
        notes.push(`Blind: -${money(blindWager)}`);
        if (!dealerQualifies) {
          mainReturns += anteWager;
          notes.push('Ante: Push');
        } else {
          notes.push(`Ante: -${money(anteWager)}`);
        }
        summaryText = 'LOSS';
      }
    }

    const mainInvested = anteWager + blindWager + playWager;
    const totalInvested = mainInvested + tripsWager;
    const returns = Math.round(mainReturns + tripsReturn);
    const mainNet = Math.round(mainReturns - mainInvested);
    const sideNet = Math.round(tripsReturn - tripsWager);
    const netProfit = Math.round(returns - totalInvested);

    return {
      pHand,
      dHand,
      dealerQualifies,
      returns,
      totalInvested,
      mainNet,
      sideNet,
      netProfit,
      notes,
      qualifyNote,
      summaryText,
    };
  };

  const dealBoardSequentially = (existingCards, newCardsToAdd, onComplete) => {
    if (!newCardsToAdd || newCardsToAdd.length === 0) {
      uthCommunityCardsRef.current = [...existingCards];
      onComplete(existingCards);
      return;
    }
    const accumulated = [...existingCards];
    uthCommunityCardsRef.current = [...existingCards, ...newCardsToAdd];
    newCardsToAdd.forEach((card, idx) => {
      scheduleUth(() => {
        accumulated.push(card);
        setUthCommunityCards([...accumulated]);
        if (idx === newCardsToAdd.length - 1) {
          scheduleUth(() => {
            onComplete([...accumulated]);
          }, 260);
        }
      }, (idx + 1) * 320);
    });
  };

  const revealDealerCardsSequentially = (dCardsRaw, onComplete) => {
    const clean = dCardsRaw.map((c) => ({ ...c, hidden: false }));
    setUthDealerCards([{ ...clean[0], hidden: true }, { ...clean[1], hidden: true }]);
    scheduleUth(() => {
      setUthDealerCards([clean[0], { ...clean[1], hidden: true }]);
      scheduleUth(() => {
        setUthDealerCards([clean[0], clean[1]]);
        scheduleUth(() => {
          onComplete(clean);
        }, 320);
      }, 420);
    }, 320);
  };

  const handleAddUthChip = (betType, chipVal) => {
    if (uthStage !== 'betting' || uthDealing) return;
    if (uthSelectedChip === 'clear' || chipVal === 'clear') {
      handleClearUthBet(betType);
      return;
    }
    const max = currentUthTier.maxBet;
    const lowChip = currentUthTier.chips[0];
    if (betType === 'ante' || betType === 'blind') {
      const current = uthBets.ante || 0;
      const maxBankrollAnte = Math.floor(Math.max(0, bankroll - (uthBets.trips || 0)) / 2);
      const rawTarget = (chipVal === 'max' || uthSelectedChip === 'max')
        ? Math.min(max, maxBankrollAnte)
        : current + (Number(chipVal) || 0);
      const next = adjustBetToConstraints(rawTarget, {
        minBet: currentUthTier.minBet,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollAnte,
      });
      if (next <= 0) return;
      setUthBets((prev) => ({ ...prev, ante: next, blind: next }));
      setUthInputTexts((prev) => ({ ...prev, ante: money(next), blind: money(next) }));
    } else if (betType === 'trips') {
      const current = uthBets.trips || 0;
      const totalOthers = (uthBets.ante || 0) + (uthBets.blind || 0);
      const maxBankrollTrips = Math.max(0, bankroll - totalOthers);
      const rawTarget = (chipVal === 'max' || uthSelectedChip === 'max')
        ? Math.min(max, maxBankrollTrips)
        : current + (Number(chipVal) || 0);
      const next = adjustBetToConstraints(rawTarget, {
        minBet: lowChip,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollTrips,
      });
      if (next <= 0) return;
      setUthBets((prev) => ({ ...prev, trips: next }));
      setUthInputTexts((prev) => ({ ...prev, trips: money(next) }));
    }
    setUthError('');
  };

  const handleUthInputChange = (betType, text) => {
    if (uthStage !== 'betting' || uthDealing) return;
    const rawVal = parseBetInput(text);
    const max = currentUthTier.maxBet;
    if (betType === 'ante' || betType === 'blind') {
      const maxAllowed = Math.min(max, Math.floor(Math.max(0, bankroll - (uthBets.trips || 0)) / 2));
      const val = Math.min(Math.max(0, rawVal), Math.max(0, maxAllowed));
      setUthBets((prev) => ({ ...prev, ante: val, blind: val }));
      setUthInputTexts((prev) => ({ ...prev, ante: text, blind: text }));
    } else if (betType === 'trips') {
      const totalOthers = (uthBets.ante || 0) + (uthBets.blind || 0);
      const maxAllowed = Math.min(max, Math.max(0, bankroll - totalOthers));
      const val = Math.min(Math.max(0, rawVal), maxAllowed);
      setUthBets((prev) => ({ ...prev, trips: val }));
      setUthInputTexts((prev) => ({ ...prev, trips: text }));
    }
    setUthError('');
  };

  const handleUthInputBlur = (betType) => {
    if (uthStage !== 'betting' || uthDealing) return;
    const lowChip = currentUthTier.chips[0];
    const max = currentUthTier.maxBet;
    if (betType === 'ante' || betType === 'blind') {
      const rawVal = parseBetInput(uthInputTexts[betType]);
      if (rawVal <= 0) {
        setUthBets((prev) => ({ ...prev, ante: 0, blind: 0 }));
        setUthInputTexts((prev) => ({ ...prev, ante: '0', blind: '0' }));
        return;
      }
      const maxBankrollAnte = Math.floor(Math.max(0, bankroll - (uthBets.trips || 0)) / 2);
      const adj = adjustBetToConstraints(rawVal, {
        minBet: currentUthTier.minBet,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollAnte,
      });
      setUthBets((prev) => ({ ...prev, ante: adj, blind: adj }));
      setUthInputTexts((prev) => ({ ...prev, ante: adj > 0 ? money(adj) : '0', blind: adj > 0 ? money(adj) : '0' }));
    } else if (betType === 'trips') {
      const rawVal = parseBetInput(uthInputTexts.trips);
      if (rawVal <= 0) {
        setUthBets((prev) => ({ ...prev, trips: 0 }));
        setUthInputTexts((prev) => ({ ...prev, trips: '0' }));
        return;
      }
      const maxBankrollTrips = Math.max(0, bankroll - (uthBets.ante || 0) - (uthBets.blind || 0));
      const adj = adjustBetToConstraints(rawVal, {
        minBet: lowChip,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollTrips,
      });
      setUthBets((prev) => ({ ...prev, trips: adj }));
      setUthInputTexts((prev) => ({ ...prev, trips: adj > 0 ? money(adj) : '0' }));
    }
  };

  const handleClearUthBet = (betType) => {
    if (uthStage !== 'betting' || uthDealing) return;
    if (betType === 'ante' || betType === 'blind') {
      setUthBets((prev) => ({ ...prev, ante: 0, blind: 0 }));
      setUthInputTexts((prev) => ({ ...prev, ante: '0', blind: '0' }));
    } else if (betType === 'trips') {
      setUthBets((prev) => ({ ...prev, trips: 0 }));
      setUthInputTexts((prev) => ({ ...prev, trips: '0' }));
    }
    setUthError('');
  };

  const handleClearAllUthBets = () => {
    if (uthStage !== 'betting' || uthDealing) return;
    setUthBets({ ante: 0, blind: 0, trips: 0, play: 0 });
    setUthInputTexts({ ante: '0', blind: '0', trips: '0' });
    setUthError('');
  };

  const handleRebetUth = () => {
    if (uthStage !== 'betting' || uthDealing) return;
    const prevPlayerBets = isMultiplayer && currentMpBettor
      ? (uthLastBetsByPlayer[currentMpBettor.id] || uthLastBets)
      : uthLastBets;
    const totalReq = (prevPlayerBets.ante || 0) + (prevPlayerBets.blind || 0) + (prevPlayerBets.trips || 0);
    if (totalReq <= 0) return;
    if (totalReq > bankroll) {
      setUthError('Insufficient bankroll for Same Bet');
      return;
    }
    setUthBets({ ...prevPlayerBets, play: 0 });
    setUthInputTexts({
      ante: (prevPlayerBets.ante || 0) > 0 ? money(prevPlayerBets.ante) : '0',
      blind: (prevPlayerBets.blind || 0) > 0 ? money(prevPlayerBets.blind) : '0',
      trips: (prevPlayerBets.trips || 0) > 0 ? money(prevPlayerBets.trips) : '0',
    });
    setUthError('');
  };

  const finishUthMpRound = (finalPlayersMap, dCardsRaw, finalCommCards) => {
    setUthDealing(true);
    revealDealerCardsSequentially(dCardsRaw, (dRevealed) => {
      const dHand = evaluate7CardPokerHand([...dRevealed, ...finalCommCards]);
      const dealerQualifies = isRigged
        ? (dHand.category >= 2 || (dHand.category === 1 && (dHand.tie?.[0] || 0) >= 4))
        : dHand.category >= 1;
      setUthDealerHandEval(dHand);
      setUthDealerQualifies(dealerQualifies);

      const roundResultsList = activeBettors.map((p) => {
        const pData = finalPlayersMap[p.id];
        if (!pData) {
          return {
            playerId: p.id,
            playerName: p.name,
            totalBet: 0,
            totalPayout: 0,
            mainPlaced: 0,
            mainReturns: 0,
            mainNet: 0,
            sidePlaced: 0,
            sideReturns: 0,
            sideNet: 0,
            netProfit: 0,
            summaryText: '0',
          };
        }
        const ev = evaluateUthHandOutcome({
          pCards: pData.cards,
          dCards: dRevealed,
          commCards: finalCommCards,
          bets: pData.bets,
          isFold: !!pData.folded,
          isUnfairMode: isUnfair,
          isRiggedMode: isRigged,
        });
        return {
          playerId: p.id,
          playerName: p.name,
          totalBet: ev.totalInvested,
          totalPayout: ev.returns,
          mainPlaced: (pData.bets.ante || 0) + (pData.bets.blind || 0) + (pData.bets.play || 0),
          mainReturns: ev.mainNet + (pData.bets.ante || 0) + (pData.bets.blind || 0) + (pData.bets.play || 0),
          mainNet: ev.mainNet,
          sidePlaced: pData.bets.trips || 0,
          sideReturns: ev.sideNet + (pData.bets.trips || 0),
          sideNet: ev.sideNet,
          netProfit: ev.netProfit,
          summaryText: ev.summaryText,
        };
      });

      const tableNet = Math.round(roundResultsList.reduce((s, r) => s + r.netProfit, 0));
      const tableMainNet = Math.round(roundResultsList.reduce((s, r) => s + (r.mainNet || 0), 0));
      const tableSideNet = Math.round(roundResultsList.reduce((s, r) => s + (r.sideNet || 0), 0));
      const playerBreakdownNotes = roundResultsList.map((r) => `${r.playerName}: ${r.summaryText} (${r.netProfit >= 0 ? `+${money(r.netProfit)}` : `-${money(Math.abs(r.netProfit))}`})`);

      // Update player bankrolls directly (since UTH wagers were not pre-deducted from bankroll)
      setSessions((prev) => {
        const updated = prev.map((s) => {
          if (s.id === activeSessionId && s.mode === 'friends') {
            let dealerNetHouseChange = 0;
            const updatedPlayers = (s.players || []).map((p) => {
              const res = roundResultsList.find((r) => r.playerId === p.id);
              if (res) {
                const newBal = Math.max(0, Math.round(p.bankroll + res.netProfit));
                dealerNetHouseChange -= res.netProfit;
                const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                return {
                  ...p,
                  bankroll: newBal,
                  roundsPlayed: (p.roundsPlayed || 0) + 1,
                  biggestWin: Math.max(p.biggestWin || 0, res.netProfit > 0 ? res.netProfit : 0),
                  biggestLoss: Math.max(p.biggestLoss || 0, res.netProfit < 0 ? Math.abs(res.netProfit) : 0),
                  peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                  gameStats: addGameStatDelta(p.gameStats, 'ultimateth', res.mainNet || 0, res.sideNet || 0, 1),
                  chipHistory: [...pHist, newBal].slice(-200),
                  status: newBal <= 0 ? 'completed' : p.status || 'active',
                };
              }
              return p;
            });

            let finalPlayers = updatedPlayers;
            if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
              finalPlayers = updatedPlayers.map((p) => {
                if (p.name === s.assignedDealer) {
                  const newBal = Math.max(0, Math.round(p.bankroll + dealerNetHouseChange));
                  const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                  return {
                    ...p,
                    bankroll: newBal,
                    roundsPlayed: (p.roundsPlayed || 0) + 1,
                    biggestWin: Math.max(p.biggestWin || 0, dealerNetHouseChange > 0 ? dealerNetHouseChange : 0),
                    biggestLoss: Math.max(p.biggestLoss || 0, dealerNetHouseChange < 0 ? Math.abs(dealerNetHouseChange) : 0),
                    peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                    gameStats: addGameStatDelta(p.gameStats, 'ultimateth', -tableMainNet, -tableSideNet, 1),
                    chipHistory: [...dHist, newBal].slice(-200),
                  };
                }
                return p;
              });
            }

            const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
            const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

            return {
              ...s,
              players: finalPlayers,
              roundsPlayed: (s.roundsPlayed || 0) + 1,
              gameStats: addGameStatDelta(s.gameStats, 'ultimateth', tableMainNet, tableSideNet, 1),
              chipHistory: [...sessHist, totalGroupChips].slice(-400),
              lastPlayed: Date.now(),
            };
          }
          return s;
        });
        persistCasinoSessions(updated, activeSessionId);
        return updated;
      });

      setUthResultBanner({
        type: tableNet > 0 ? 'win' : tableNet < 0 ? 'loss' : 'push',
        netProfit: tableNet,
        totalNet: tableNet,
        text: 'Table Showdown',
        playerHandName: '',
        dealerHandName: dHand.name,
        qualifyNote: `Dealer: ${dHand.name}${dealerQualifies ? '' : ' (No Qualify)'}`,
        notes: playerBreakdownNotes,
      });

      setUthDealing(false);
      setUthStage('showdown');
      scheduleUth(() => {
        setMpRoundResults(roundResultsList);
        setMpStage('results');
      }, 1100);
    });
  };

  const handleDealUth = () => {
    if (uthDealing || uthStage !== 'betting') return;
    const lowChip = currentUthTier.chips[0];
    const max = currentUthTier.maxBet;
    const rawTrips = parseBetInput(uthInputTexts.trips) || uthBets.trips || 0;
    const rawAnte = parseBetInput(uthInputTexts.ante) || uthBets.ante || 0;
    const normAnte = adjustBetToConstraints(rawAnte, {
      minBet: currentUthTier.minBet,
      maxBet: max,
      step: lowChip,
      maxBankroll: Math.floor(bankroll / 2),
    });
    const normTrips = adjustBetToConstraints(rawTrips, {
      minBet: lowChip,
      maxBet: max,
      step: lowChip,
      maxBankroll: Math.max(0, bankroll - normAnte * 2),
    });
    const effectiveBets = { ante: normAnte, blind: normAnte, trips: normTrips, play: 0 };
    if (normAnte !== uthBets.ante || normTrips !== uthBets.trips) {
      setUthBets(effectiveBets);
      setUthInputTexts({
        ante: normAnte > 0 ? money(normAnte) : '0',
        blind: normAnte > 0 ? money(normAnte) : '0',
        trips: normTrips > 0 ? money(normTrips) : '0',
      });
    }
    if (effectiveBets.ante <= 0) {
      setUthError(`Ante bet is required (Minimum ${money(currentUthTier.minBet)})`);
      return;
    }
    if (effectiveBets.ante < currentUthTier.minBet) {
      setUthError(`Minimum Ante bet is ${money(currentUthTier.minBet)}`);
      return;
    }
    const totalBet = effectiveBets.ante + effectiveBets.blind + effectiveBets.trips;
    if (totalBet > bankroll) {
      setUthError('Total bets exceed available bankroll.');
      return;
    }

    clearUthTimeouts();
    setUthDealing(true);
    setUthResultBanner(null);
    setUthError('');
    setUthPlayerHandEval(null);
    setUthDealerHandEval(null);
    setUthDealerQualifies(false);
    uthStartBankrollRef.current = bankroll;

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      setUthLastBetsByPlayer((prev) => ({ ...prev, [pid]: { ...effectiveBets } }));

      const isFirstMpPlayer = Object.keys(uthMpPlayersRef.current).length === 0;
      if (isFirstMpPlayer) {
        uthDealerCardsRef.current = [];
        uthCommunityCardsRef.current = [];
        uthMpPlayersRef.current = {};
        uthDeckRef.current = create1DeckShoe();
      }
      const roundDeck = uthDeckRef.current.length >= 10 ? [...uthDeckRef.current] : create1DeckShoe();
      const roundDealerCards = (!isFirstMpPlayer && uthDealerCardsRef.current.length === 2)
        ? uthDealerCardsRef.current
        : [
            { ...drawUniqueUthCard(roundDeck), hidden: true },
            { ...drawUniqueUthCard(roundDeck), hidden: true },
          ];
      if (isFirstMpPlayer || uthDealerCardsRef.current.length !== 2) {
        roundDealerCards.forEach((c) => { c.hidden = true; });
        uthDealerCardsRef.current = roundDealerCards;
      }

      const p1 = drawUniqueUthCard(roundDeck, roundDealerCards);
      const p2 = drawUniqueUthCard(roundDeck, [...roundDealerCards, p1]);
      const playerEntry = {
        bets: { ...effectiveBets, play: 0 },
        cards: [p1, p2],
        preflopAction: null,
        flopAction: null,
        riverAction: null,
        folded: false,
      };

      const nextMpPlayers = { ...uthMpPlayersRef.current, [pid]: playerEntry };
      uthMpPlayersRef.current = nextMpPlayers;
      uthDeckRef.current = roundDeck;
      setUthMpPlayers(nextMpPlayers);
      setUthDeck(roundDeck);
      if (isFirstMpPlayer) {
        setUthDealerCards([]);
        setUthCommunityCards([]);
      }
      setUthPlayerCards([]);
      setUthCardsRevealed(false);

      // Deal cards one at a time with slight delay
      if (isFirstMpPlayer) {
        scheduleUth(() => setUthPlayerCards([{ ...p1, hidden: true }]), 180);
        scheduleUth(() => setUthDealerCards([roundDealerCards[0]]), 360);
        scheduleUth(() => setUthPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }]), 540);
        scheduleUth(() => {
          setUthDealerCards(roundDealerCards);
          setUthDealing(false);
          setUthStage('preflop');
        }, 720);
      } else {
        scheduleUth(() => setUthPlayerCards([{ ...p1, hidden: true }]), 200);
        scheduleUth(() => {
          setUthPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }]);
          setUthDealing(false);
          setUthStage('preflop');
        }, 420);
      }
      return;
    }

    // SOLO DEAL (one card at a time)
    setUthLastBets({ ...effectiveBets });
    setUthCardsRevealed(true);

    uthDealerCardsRef.current = [];
    uthCommunityCardsRef.current = [];
    uthMpPlayersRef.current = {};

    const deck = create1DeckShoe();
    const p1 = drawUniqueUthCard(deck);
    const p2 = drawUniqueUthCard(deck, [p1]);
    const d1 = { ...drawUniqueUthCard(deck, [p1, p2]), hidden: true };
    const d2 = { ...drawUniqueUthCard(deck, [p1, p2, d1]), hidden: true };

    uthDealerCardsRef.current = [d1, d2];
    uthDeckRef.current = deck;

    setUthPlayerCards([]);
    setUthDealerCards([]);
    setUthCommunityCards([]);
    setUthDeck(deck);

    scheduleUth(() => setUthPlayerCards([p1]), 180);
    scheduleUth(() => setUthDealerCards([d1]), 360);
    scheduleUth(() => setUthPlayerCards([p1, p2]), 540);
    scheduleUth(() => {
      setUthDealerCards([d1, d2]);
      setUthDealing(false);
      setUthStage('preflop');
    }, 720);
  };

  const advanceMpAfterPreflop = (updatedPlayersMap) => {
    if (mpCurrentBetIndex + 1 < activeBettors.length) {
      const nextIdx = mpCurrentBetIndex + 1;
      const nextPlayer = activeBettors[nextIdx];
      const restored = nextPlayer
        ? getRestorableUthBets(uthLastBetsByPlayer[nextPlayer.id], nextPlayer.bankroll)
        : { bets: { ante: 0, blind: 0, trips: 0, play: 0 }, texts: { ante: '0', blind: '0', trips: '0' } };
      setMpCurrentBetIndex(nextIdx);
      setUthBets(restored.bets);
      setUthInputTexts(restored.texts);
      setUthPlayerCards([]);
      setUthCardsRevealed(false);
      setUthStage('betting');
      return;
    }

    // All players placed bets & acted preflop -> deal Flop 1 card at a time!
    setMpStage('action');
    setUthDealing(true);
    setUthPlayerCards([]);
    setUthCardsRevealed(false);

    const deck = [...uthDeckRef.current];
    const c1 = drawUniqueUthCard(deck);
    const c2 = drawUniqueUthCard(deck, [c1]);
    const c3 = drawUniqueUthCard(deck, [c1, c2]);
    uthDeckRef.current = deck;
    setUthDeck(deck);

    const flopQueue = activeBettors.filter((p) => updatedPlayersMap[p.id]?.preflopAction === 'check').map((p) => p.id);

    dealBoardSequentially([], [c1, c2, c3], (flopCards) => {
      if (flopQueue.length > 0) {
        const firstId = flopQueue[0];
        const firstData = updatedPlayersMap[firstId];
        setUthMpQueue(flopQueue);
        setUthMpQueueIdx(0);
        setUthBets({ ...firstData.bets });
        setUthInputTexts({
          ante: (firstData.bets.ante || 0) > 0 ? money(firstData.bets.ante) : '0',
          blind: (firstData.bets.blind || 0) > 0 ? money(firstData.bets.blind) : '0',
          trips: (firstData.bets.trips || 0) > 0 ? money(firstData.bets.trips) : '0',
        });
        setUthPlayerCards(firstData.cards.map((c) => ({ ...c, hidden: true })));
        setUthCardsRevealed(false);
        setUthDealing(false);
        setUthStage('flop');
      } else {
        // Everyone played 3x/4x preflop -> deal Turn & River one at a time, then dealer reveal
        const nextDeck = [...uthDeckRef.current];
        const c4 = drawUniqueUthCard(nextDeck, flopCards);
        const c5 = drawUniqueUthCard(nextDeck, [...flopCards, c4]);
        uthDeckRef.current = nextDeck;
        setUthDeck(nextDeck);
        dealBoardSequentially(flopCards, [c4, c5], (fullComm) => {
          finishUthMpRound(updatedPlayersMap, uthDealerCardsRef.current, fullComm);
        });
      }
    });
  };

  // Preflop Actions (Check or Play 3x/4x)
  const handleUthPreflopPlay = (multiplier) => {
    if (uthDealing || uthStage !== 'preflop') return;
    if (isMultiplayer && !uthCardsRevealed) return;
    const playWager = uthBets.ante * multiplier;
    const committed = (uthBets.ante || 0) + (uthBets.blind || 0) + (uthBets.trips || 0);
    if (committed + playWager > bankroll) {
      setUthError(`Insufficient bankroll for Play ${multiplier}x (${money(playWager)})`);
      return;
    }
    setUthError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...uthMpPlayersRef.current,
        [pid]: {
          ...uthMpPlayersRef.current[pid],
          bets: { ...uthMpPlayersRef.current[pid].bets, play: playWager },
          preflopAction: `play${multiplier}`,
        },
      };
      uthMpPlayersRef.current = updatedMap;
      setUthMpPlayers(updatedMap);
      setUthBets((prev) => ({ ...prev, play: playWager }));
      advanceMpAfterPreflop(updatedMap);
      return;
    }

    setUthBets((prev) => ({ ...prev, play: playWager }));
    setUthDealing(true);
    const deck = [...uthDeckRef.current];
    const commCards = [];
    for (let i = 0; i < 5; i++) {
      commCards.push(drawUniqueUthCard(deck, [...uthPlayerCards, ...commCards]));
    }
    uthDeckRef.current = deck;
    setUthDeck(deck);

    dealBoardSequentially([], commCards, (fullBoard) => {
      revealDealerCardsSequentially(uthDealerCardsRef.current, (dRevealed) => {
        resolveUthShowdown(uthPlayerCards, dRevealed, fullBoard, false, playWager);
      });
    });
  };

  const handleUthPreflopCheck = () => {
    if (uthDealing || uthStage !== 'preflop') return;
    if (isMultiplayer && !uthCardsRevealed) return;
    setUthError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...uthMpPlayersRef.current,
        [pid]: {
          ...uthMpPlayersRef.current[pid],
          preflopAction: 'check',
        },
      };
      uthMpPlayersRef.current = updatedMap;
      setUthMpPlayers(updatedMap);
      advanceMpAfterPreflop(updatedMap);
      return;
    }

    setUthDealing(true);
    const deck = [...uthDeckRef.current];
    const flopCards = [];
    for (let i = 0; i < 3; i++) {
      flopCards.push(drawUniqueUthCard(deck, [...uthPlayerCards, ...flopCards]));
    }
    uthDeckRef.current = deck;
    setUthDeck(deck);

    dealBoardSequentially([], flopCards, () => {
      setUthDealing(false);
      setUthStage('flop');
    });
  };

  const advanceMpAfterFlop = (updatedPlayersMap) => {
    if (uthMpQueueIdx + 1 < uthMpQueue.length) {
      const nextIdx = uthMpQueueIdx + 1;
      const nextId = uthMpQueue[nextIdx];
      const nextData = updatedPlayersMap[nextId];
      setUthMpQueueIdx(nextIdx);
      setUthBets({ ...nextData.bets });
      setUthInputTexts({
        ante: (nextData.bets.ante || 0) > 0 ? money(nextData.bets.ante) : '0',
        blind: (nextData.bets.blind || 0) > 0 ? money(nextData.bets.blind) : '0',
        trips: (nextData.bets.trips || 0) > 0 ? money(nextData.bets.trips) : '0',
      });
      setUthPlayerCards(nextData.cards.map((c) => ({ ...c, hidden: true })));
      setUthCardsRevealed(false);
      return;
    }

    setUthDealing(true);
    setUthPlayerCards([]);
    setUthCardsRevealed(false);
    const deck = [...uthDeckRef.current];
    const existingBoard = [...uthCommunityCardsRef.current];
    const nextQueue = activeBettors.filter((p) => updatedPlayersMap[p.id]?.flopAction === 'check').map((p) => p.id);

    if (isAdvantage && nextQueue.length > 0) {
      const c4 = drawUniqueUthCard(deck, existingBoard);
      uthDeckRef.current = deck;
      setUthDeck(deck);
      dealBoardSequentially(existingBoard, [c4], () => {
        const firstId = nextQueue[0];
        const firstData = updatedPlayersMap[firstId];
        setUthMpQueue(nextQueue);
        setUthMpQueueIdx(0);
        setUthBets({ ...firstData.bets });
        setUthInputTexts({
          ante: (firstData.bets.ante || 0) > 0 ? money(firstData.bets.ante) : '0',
          blind: (firstData.bets.blind || 0) > 0 ? money(firstData.bets.blind) : '0',
          trips: (firstData.bets.trips || 0) > 0 ? money(firstData.bets.trips) : '0',
        });
        setUthPlayerCards(firstData.cards.map((c) => ({ ...c, hidden: true })));
        setUthCardsRevealed(false);
        setUthDealing(false);
        setUthStage('turn');
      });
      return;
    }

    const c4 = drawUniqueUthCard(deck, existingBoard);
    const c5 = drawUniqueUthCard(deck, [...existingBoard, c4]);
    const turnRiver = [c4, c5];
    uthDeckRef.current = deck;
    setUthDeck(deck);

    dealBoardSequentially(existingBoard, turnRiver, (fullBoard) => {
      if (nextQueue.length > 0) {
        const firstId = nextQueue[0];
        const firstData = updatedPlayersMap[firstId];
        setUthMpQueue(nextQueue);
        setUthMpQueueIdx(0);
        setUthBets({ ...firstData.bets });
        setUthInputTexts({
          ante: (firstData.bets.ante || 0) > 0 ? money(firstData.bets.ante) : '0',
          blind: (firstData.bets.blind || 0) > 0 ? money(firstData.bets.blind) : '0',
          trips: (firstData.bets.trips || 0) > 0 ? money(firstData.bets.trips) : '0',
        });
        setUthPlayerCards(firstData.cards.map((c) => ({ ...c, hidden: true })));
        setUthCardsRevealed(false);
        setUthDealing(false);
        setUthStage('river');
      } else {
        finishUthMpRound(updatedPlayersMap, uthDealerCardsRef.current, fullBoard);
      }
    });
  };

  // Flop Actions (Check or Play 2x; plus 3x in Advantage Mode)
  const handleUthFlopPlay = (multiplier = 2) => {
    if (uthDealing || uthStage !== 'flop') return;
    if (isMultiplayer && !uthCardsRevealed) return;
    const safeMult = multiplier === 3 && isAdvantage ? 3 : 2;
    const playWager = uthBets.ante * safeMult;
    const committed = (uthBets.ante || 0) + (uthBets.blind || 0) + (uthBets.trips || 0);
    if (committed + playWager > bankroll) {
      setUthError(`Insufficient bankroll for Play ${safeMult}x (${money(playWager)})`);
      return;
    }
    setUthError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...uthMpPlayersRef.current,
        [pid]: {
          ...uthMpPlayersRef.current[pid],
          bets: { ...uthMpPlayersRef.current[pid].bets, play: playWager },
          flopAction: `play${safeMult}`,
        },
      };
      uthMpPlayersRef.current = updatedMap;
      setUthMpPlayers(updatedMap);
      setUthBets((prev) => ({ ...prev, play: playWager }));
      advanceMpAfterFlop(updatedMap);
      return;
    }

    setUthBets((prev) => ({ ...prev, play: playWager }));
    setUthDealing(true);
    const deck = [...uthDeckRef.current];
    const existingBoard = [...uthCommunityCardsRef.current];
    const c4 = drawUniqueUthCard(deck, [...uthPlayerCards, ...existingBoard]);
    const c5 = drawUniqueUthCard(deck, [...uthPlayerCards, ...existingBoard, c4]);
    const turnRiver = [c4, c5];
    uthDeckRef.current = deck;
    setUthDeck(deck);

    dealBoardSequentially(existingBoard, turnRiver, (fullBoard) => {
      revealDealerCardsSequentially(uthDealerCardsRef.current, (dRevealed) => {
        resolveUthShowdown(uthPlayerCards, dRevealed, fullBoard, false, playWager);
      });
    });
  };

  const handleUthFlopCheck = () => {
    if (uthDealing || uthStage !== 'flop') return;
    if (isMultiplayer && !uthCardsRevealed) return;
    setUthError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...uthMpPlayersRef.current,
        [pid]: {
          ...uthMpPlayersRef.current[pid],
          flopAction: 'check',
        },
      };
      uthMpPlayersRef.current = updatedMap;
      setUthMpPlayers(updatedMap);
      advanceMpAfterFlop(updatedMap);
      return;
    }

    setUthDealing(true);
    const deck = [...uthDeckRef.current];
    const existingBoard = [...uthCommunityCardsRef.current];
    const c4 = drawUniqueUthCard(deck, [...uthPlayerCards, ...existingBoard]);
    if (isAdvantage) {
      uthDeckRef.current = deck;
      setUthDeck(deck);
      dealBoardSequentially(existingBoard, [c4], () => {
        setUthDealing(false);
        setUthStage('turn');
      });
      return;
    }
    const c5 = drawUniqueUthCard(deck, [...uthPlayerCards, ...existingBoard, c4]);
    const turnRiver = [c4, c5];
    uthDeckRef.current = deck;
    setUthDeck(deck);

    dealBoardSequentially(existingBoard, turnRiver, () => {
      setUthDealing(false);
      setUthStage('river');
    });
  };

  const advanceMpAfterTurn = (updatedPlayersMap) => {
    if (uthMpQueueIdx + 1 < uthMpQueue.length) {
      const nextIdx = uthMpQueueIdx + 1;
      const nextId = uthMpQueue[nextIdx];
      const nextData = updatedPlayersMap[nextId];
      setUthMpQueueIdx(nextIdx);
      setUthBets({ ...nextData.bets });
      setUthInputTexts({
        ante: (nextData.bets.ante || 0) > 0 ? money(nextData.bets.ante) : '0',
        blind: (nextData.bets.blind || 0) > 0 ? money(nextData.bets.blind) : '0',
        trips: (nextData.bets.trips || 0) > 0 ? money(nextData.bets.trips) : '0',
      });
      setUthPlayerCards(nextData.cards.map((c) => ({ ...c, hidden: true })));
      setUthCardsRevealed(false);
      return;
    }

    setUthDealing(true);
    setUthPlayerCards([]);
    setUthCardsRevealed(false);
    const deck = [...uthDeckRef.current];
    const existingBoard = [...uthCommunityCardsRef.current];
    const c5 = drawUniqueUthCard(deck, existingBoard);
    uthDeckRef.current = deck;
    setUthDeck(deck);

    const riverQueue = activeBettors.filter((p) => updatedPlayersMap[p.id]?.turnAction === 'check').map((p) => p.id);

    dealBoardSequentially(existingBoard, [c5], (fullBoard) => {
      if (riverQueue.length > 0) {
        const firstId = riverQueue[0];
        const firstData = updatedPlayersMap[firstId];
        setUthMpQueue(riverQueue);
        setUthMpQueueIdx(0);
        setUthBets({ ...firstData.bets });
        setUthInputTexts({
          ante: (firstData.bets.ante || 0) > 0 ? money(firstData.bets.ante) : '0',
          blind: (firstData.bets.blind || 0) > 0 ? money(firstData.bets.blind) : '0',
          trips: (firstData.bets.trips || 0) > 0 ? money(firstData.bets.trips) : '0',
        });
        setUthPlayerCards(firstData.cards.map((c) => ({ ...c, hidden: true })));
        setUthCardsRevealed(false);
        setUthDealing(false);
        setUthStage('river');
      } else {
        finishUthMpRound(updatedPlayersMap, uthDealerCardsRef.current, fullBoard);
      }
    });
  };

  // Advantage Mode Turn Actions (Check or Play 2x)
  const handleUthTurnPlay = () => {
    if (uthDealing || uthStage !== 'turn') return;
    if (isMultiplayer && !uthCardsRevealed) return;
    const playWager = uthBets.ante * 2;
    const committed = (uthBets.ante || 0) + (uthBets.blind || 0) + (uthBets.trips || 0);
    if (committed + playWager > bankroll) {
      setUthError(`Insufficient bankroll for Play 2x (${money(playWager)})`);
      return;
    }
    setUthError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...uthMpPlayersRef.current,
        [pid]: {
          ...uthMpPlayersRef.current[pid],
          bets: { ...uthMpPlayersRef.current[pid].bets, play: playWager },
          turnAction: 'play2',
        },
      };
      uthMpPlayersRef.current = updatedMap;
      setUthMpPlayers(updatedMap);
      setUthBets((prev) => ({ ...prev, play: playWager }));
      advanceMpAfterTurn(updatedMap);
      return;
    }

    setUthBets((prev) => ({ ...prev, play: playWager }));
    setUthDealing(true);
    const deck = [...uthDeckRef.current];
    const existingBoard = [...uthCommunityCardsRef.current];
    const c5 = drawUniqueUthCard(deck, [...uthPlayerCards, ...existingBoard]);
    uthDeckRef.current = deck;
    setUthDeck(deck);

    dealBoardSequentially(existingBoard, [c5], (fullBoard) => {
      revealDealerCardsSequentially(uthDealerCardsRef.current, (dRevealed) => {
        resolveUthShowdown(uthPlayerCards, dRevealed, fullBoard, false, playWager);
      });
    });
  };

  const handleUthTurnCheck = () => {
    if (uthDealing || uthStage !== 'turn') return;
    if (isMultiplayer && !uthCardsRevealed) return;
    setUthError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...uthMpPlayersRef.current,
        [pid]: {
          ...uthMpPlayersRef.current[pid],
          turnAction: 'check',
        },
      };
      uthMpPlayersRef.current = updatedMap;
      setUthMpPlayers(updatedMap);
      advanceMpAfterTurn(updatedMap);
      return;
    }

    setUthDealing(true);
    const deck = [...uthDeckRef.current];
    const existingBoard = [...uthCommunityCardsRef.current];
    const c5 = drawUniqueUthCard(deck, [...uthPlayerCards, ...existingBoard]);
    uthDeckRef.current = deck;
    setUthDeck(deck);

    dealBoardSequentially(existingBoard, [c5], () => {
      setUthDealing(false);
      setUthStage('river');
    });
  };

  const advanceMpAfterRiver = (updatedPlayersMap) => {
    if (uthMpQueueIdx + 1 < uthMpQueue.length) {
      const nextIdx = uthMpQueueIdx + 1;
      const nextId = uthMpQueue[nextIdx];
      const nextData = updatedPlayersMap[nextId];
      setUthMpQueueIdx(nextIdx);
      setUthBets({ ...nextData.bets });
      setUthInputTexts({
        ante: (nextData.bets.ante || 0) > 0 ? money(nextData.bets.ante) : '0',
        blind: (nextData.bets.blind || 0) > 0 ? money(nextData.bets.blind) : '0',
        trips: (nextData.bets.trips || 0) > 0 ? money(nextData.bets.trips) : '0',
      });
      setUthPlayerCards(nextData.cards.map((c) => ({ ...c, hidden: true })));
      setUthCardsRevealed(false);
      return;
    }
    setUthPlayerCards([]);
    setUthCardsRevealed(false);
    finishUthMpRound(updatedPlayersMap, uthDealerCardsRef.current, uthCommunityCardsRef.current);
  };

  // River Actions (Play 1x or Fold)
  const handleUthRiverPlay = () => {
    if (uthDealing || uthStage !== 'river') return;
    if (isMultiplayer && !uthCardsRevealed) return;
    const playWager = uthBets.ante * 1;
    const committed = (uthBets.ante || 0) + (uthBets.blind || 0) + (uthBets.trips || 0);
    if (committed + playWager > bankroll) {
      setUthError(`Insufficient bankroll for Play 1x (${money(playWager)})`);
      return;
    }
    setUthError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...uthMpPlayersRef.current,
        [pid]: {
          ...uthMpPlayersRef.current[pid],
          bets: { ...uthMpPlayersRef.current[pid].bets, play: playWager },
          riverAction: 'play1',
        },
      };
      uthMpPlayersRef.current = updatedMap;
      setUthMpPlayers(updatedMap);
      setUthBets((prev) => ({ ...prev, play: playWager }));
      advanceMpAfterRiver(updatedMap);
      return;
    }

    setUthBets((prev) => ({ ...prev, play: playWager }));
    setUthDealing(true);
    revealDealerCardsSequentially(uthDealerCardsRef.current, (dRevealed) => {
      resolveUthShowdown(uthPlayerCards, dRevealed, uthCommunityCardsRef.current, false, playWager);
    });
  };

  const handleUthRiverFold = () => {
    if (uthDealing || uthStage !== 'river') return;
    if (isMultiplayer && !uthCardsRevealed) return;
    setUthError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...uthMpPlayersRef.current,
        [pid]: {
          ...uthMpPlayersRef.current[pid],
          riverAction: 'fold',
          folded: true,
        },
      };
      uthMpPlayersRef.current = updatedMap;
      setUthMpPlayers(updatedMap);
      advanceMpAfterRiver(updatedMap);
      return;
    }

    setUthDealing(true);
    revealDealerCardsSequentially(uthDealerCardsRef.current, (dRevealed) => {
      resolveUthShowdown(uthPlayerCards, dRevealed, uthCommunityCardsRef.current, true, 0);
    });
  };

  // Solo Showdown Evaluator
  const resolveUthShowdown = (pCards, dCardsRevealed, commCards, isFold, playWager = 0) => {
    setUthDealerCards(dCardsRevealed);
    const ev = evaluateUthHandOutcome({
      pCards,
      dCards: dCardsRevealed,
      commCards,
      bets: { ...uthBets, play: playWager },
      isFold,
      isUnfairMode: isUnfair,
      isRiggedMode: isRigged,
    });

    setUthPlayerHandEval(ev.pHand);
    setUthDealerHandEval(ev.dHand);
    setUthDealerQualifies(ev.dealerQualifies);

    // The starting-hand challenge only counts hands that actually beat the dealer.
    recordChallenge(recordUthHand, {
      cards: pCards,
      won: !isFold && ev.pHand.score > ev.dHand.score,
    });

    const startBal = uthStartBankrollRef.current ?? bankroll;
    const newBal = Math.max(0, Math.round(startBal + ev.netProfit));
    updateSessionStats(ev.netProfit, newBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta: ev.mainNet,
      sideNetDelta: ev.sideNet,
      gameKey: 'ultimateth',
    });

    setUthResultBanner({
      type: ev.netProfit > 0 ? 'win' : ev.netProfit < 0 ? 'loss' : 'push',
      netProfit: ev.netProfit,
      totalNet: ev.netProfit,
      text: ev.summaryText,
      playerHandName: ev.pHand.name,
      dealerHandName: ev.dHand.name,
      qualifyNote: ev.qualifyNote,
      notes: ev.notes,
    });

    setUthDealing(false);
    setUthStage('showdown');
  };

  const handleShowUthCards = () => {
    if (!isMultiplayer || uthDealing) return;
    const pid = currentMpBettor?.id;
    const storedCards = pid && uthMpPlayersRef.current[pid]?.cards ? uthMpPlayersRef.current[pid].cards : uthPlayerCards;
    setUthPlayerCards(storedCards.map((c) => ({ ...c, hidden: false })));
    setUthCardsRevealed(true);
  };

  const handleNextUthHand = () => {
    if (uthDealing) return;
    clearUthTimeouts();
    uthDeckRef.current = [];
    uthDealerCardsRef.current = [];
    uthCommunityCardsRef.current = [];
    uthMpPlayersRef.current = {};
    setUthDeck([]);
    setUthStage('betting');
    setUthResultBanner(null);
    setUthPlayerCards([]);
    setUthDealerCards([]);
    setUthCommunityCards([]);
    setUthPlayerHandEval(null);
    setUthDealerHandEval(null);
    setUthDealerQualifies(false);
    const restored = getRestorableUthBets(uthLastBets, bankroll);
    setUthBets(restored.bets);
    setUthInputTexts(restored.texts);
  };

  // ==========================================
  // 3 CARD POKER HANDLERS
  // ==========================================
  const getTcpBetMax = (betType) => {
    if (betType === 'pairPlus') return sideBetCap(currentTcpTier, 15);
    if (betType === 'sixCard') return sideBetCap(currentTcpTier, 10);
    return currentTcpTier.maxBet;
  };

  const handleAddTcpChip = (betType, chipVal) => {
    if (tcpStage !== 'betting' || tcpDealing) return;
    if (tcpSelectedChip === 'clear' || chipVal === 'clear') {
      handleClearTcpBet(betType);
      return;
    }
    const lowChip = currentTcpTier.chips[0];
    const max = getTcpBetMax(betType);
    if (betType === 'ante') {
      const current = tcpBets.ante || 0;
      const maxBankrollAnte = Math.floor(Math.max(0, bankroll - (tcpBets.pairPlus || 0) - (tcpBets.sixCard || 0)) / 2);
      const rawTarget = (chipVal === 'max' || tcpSelectedChip === 'max')
        ? Math.min(max, maxBankrollAnte)
        : current + (Number(chipVal) || 0);
      const next = adjustBetToConstraints(rawTarget, {
        minBet: currentTcpTier.minBet,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollAnte,
      });
      if (next <= 0) return;
      setTcpBets((prev) => ({ ...prev, ante: next }));
      setTcpInputTexts((prev) => ({ ...prev, ante: money(next) }));
    } else if (betType === 'pairPlus' || betType === 'sixCard') {
      const current = tcpBets[betType] || 0;
      const otherSide = betType === 'pairPlus' ? (tcpBets.sixCard || 0) : (tcpBets.pairPlus || 0);
      const committedMain = (tcpBets.ante || 0) * 2;
      const maxBankrollSide = Math.max(0, bankroll - committedMain - otherSide);
      const rawTarget = (chipVal === 'max' || tcpSelectedChip === 'max')
        ? Math.min(max, maxBankrollSide)
        : current + (Number(chipVal) || 0);
      const next = adjustBetToConstraints(rawTarget, {
        minBet: lowChip,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollSide,
      });
      if (next <= 0) return;
      setTcpBets((prev) => ({ ...prev, [betType]: next }));
      setTcpInputTexts((prev) => ({ ...prev, [betType]: money(next) }));
    }
    setTcpError('');
  };

  const handleTcpInputChange = (betType, text) => {
    if (tcpStage !== 'betting' || tcpDealing) return;
    const rawVal = parseBetInput(text);
    const max = getTcpBetMax(betType);
    if (betType === 'ante') {
      const maxAllowed = Math.min(max, Math.floor(Math.max(0, bankroll - (tcpBets.pairPlus || 0) - (tcpBets.sixCard || 0)) / 2));
      const val = Math.min(Math.max(0, rawVal), Math.max(0, maxAllowed));
      setTcpBets((prev) => ({ ...prev, ante: val }));
      setTcpInputTexts((prev) => ({ ...prev, ante: text }));
    } else if (betType === 'pairPlus' || betType === 'sixCard') {
      const otherSide = betType === 'pairPlus' ? (tcpBets.sixCard || 0) : (tcpBets.pairPlus || 0);
      const committedMain = (tcpBets.ante || 0) * 2;
      const maxAllowed = Math.min(max, Math.max(0, bankroll - committedMain - otherSide));
      const val = Math.min(Math.max(0, rawVal), Math.max(0, maxAllowed));
      setTcpBets((prev) => ({ ...prev, [betType]: val }));
      setTcpInputTexts((prev) => ({ ...prev, [betType]: text }));
    }
    setTcpError('');
  };

  const handleTcpInputBlur = (betType) => {
    if (tcpStage !== 'betting' || tcpDealing) return;
    const lowChip = currentTcpTier.chips[0];
    const max = getTcpBetMax(betType);
    const rawVal = parseBetInput(tcpInputTexts[betType]);
    if (rawVal <= 0) {
      setTcpBets((prev) => ({ ...prev, [betType]: 0 }));
      setTcpInputTexts((prev) => ({ ...prev, [betType]: '0' }));
      return;
    }
    if (betType === 'ante') {
      const maxBankrollAnte = Math.floor(Math.max(0, bankroll - (tcpBets.pairPlus || 0) - (tcpBets.sixCard || 0)) / 2);
      const adj = adjustBetToConstraints(rawVal, {
        minBet: currentTcpTier.minBet,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollAnte,
      });
      setTcpBets((prev) => ({ ...prev, ante: adj }));
      setTcpInputTexts((prev) => ({ ...prev, ante: adj > 0 ? money(adj) : '0' }));
    } else if (betType === 'pairPlus' || betType === 'sixCard') {
      const otherSide = betType === 'pairPlus' ? (tcpBets.sixCard || 0) : (tcpBets.pairPlus || 0);
      const maxBankrollSide = Math.max(0, bankroll - (tcpBets.ante || 0) * 2 - otherSide);
      const adj = adjustBetToConstraints(rawVal, {
        minBet: lowChip,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollSide,
      });
      setTcpBets((prev) => ({ ...prev, [betType]: adj }));
      setTcpInputTexts((prev) => ({ ...prev, [betType]: adj > 0 ? money(adj) : '0' }));
    }
  };

  const handleClearTcpBet = (betType) => {
    if (tcpStage !== 'betting' || tcpDealing) return;
    setTcpBets((prev) => ({ ...prev, [betType]: 0 }));
    setTcpInputTexts((prev) => ({ ...prev, [betType]: '0' }));
    setTcpError('');
  };

  const handleClearAllTcpBets = () => {
    if (tcpStage !== 'betting' || tcpDealing) return;
    setTcpBets({ ante: 0, pairPlus: 0, sixCard: 0, play: 0 });
    setTcpInputTexts({ ante: '0', pairPlus: '0', sixCard: '0' });
    setTcpError('');
  };

  const handleRebetTcp = () => {
    if (tcpStage !== 'betting' || tcpDealing) return;
    const prevPlayerBets = isMultiplayer && currentMpBettor
      ? (tcpLastBetsByPlayer[currentMpBettor.id] || tcpLastBets)
      : tcpLastBets;
    const ante = Math.max(0, Math.round(prevPlayerBets?.ante || 0));
    const pairPlus = Math.max(0, Math.round(prevPlayerBets?.pairPlus || 0));
    const sixCard = Math.max(0, Math.round(prevPlayerBets?.sixCard || 0));
    if (ante + pairPlus + sixCard <= 0) return;
    if (ante * 2 + pairPlus + sixCard > bankroll) {
      setTcpError('Insufficient bankroll for Same Bet');
      return;
    }
    setTcpBets({ ante, pairPlus, sixCard, play: 0 });
    setTcpInputTexts({
      ante: ante > 0 ? money(ante) : '0',
      pairPlus: pairPlus > 0 ? money(pairPlus) : '0',
      sixCard: sixCard > 0 ? money(sixCard) : '0',
    });
    setTcpError('');
  };

  const evaluateTcpHandOutcome = ({ pCards, dCards, bets, isFold, isUnfairMode, isRiggedMode = false }) => {
    const pHand = evaluate3CardPokerHand(pCards);
    const dHand = evaluate3CardPokerHand(dCards);
    const dealerQualifies = isDealerQualifies3CP(dHand, isRiggedMode);

    const anteWager = bets.ante || 0;
    const pairPlusWager = bets.pairPlus || 0;
    const sixCardWager = bets.sixCard || 0;
    const playWager = bets.play || 0;
    const notes = [];

    // 1. Main Bets: Ante + Play + Ante Bonus
    let mainReturns = 0;
    let summaryText = '';
    const qualifyNote = dealerQualifies ? `Dealer: ${dHand.name}` : `Dealer: ${dHand.name} (No Qualify)`;

    if (anteWager > 0) {
      if (isFold) {
        notes.push(`Folded: Ante -${money(anteWager)}`);
        summaryText = 'FOLDED';
      } else {
        // Ante Bonus (always paid when Play bet placed, regardless of dealer hand!)
        let anteBonusWin = 0;
        if (pHand.category === 5) anteBonusWin = anteWager * 5;
        else if (pHand.category === 4) anteBonusWin = anteWager * 4;
        else if (pHand.category === 3) anteBonusWin = anteWager * 1;

        if (!dealerQualifies) {
          mainReturns += anteWager * 2 + playWager;
          notes.push(`Ante: +${money(anteWager)}`);
          notes.push('Play: Push');
          summaryText = 'WIN';
        } else if (pHand.score > dHand.score) {
          mainReturns += anteWager * 2 + playWager * 2;
          notes.push(`Ante & Play: +${money((anteWager + playWager))}`);
          summaryText = 'WIN';
        } else if (pHand.score === dHand.score) {
          mainReturns += anteWager + playWager;
          notes.push('Ante & Play: Push');
          summaryText = 'PUSH';
        } else {
          notes.push(`Ante & Play: -${money((anteWager + playWager))}`);
          summaryText = 'LOSS';
        }

        if (anteBonusWin > 0) {
          anteBonusWin = Math.round(anteBonusWin);
          mainReturns += anteBonusWin;
          notes.push(`Ante Bonus (${pHand.name}): +${money(anteBonusWin)}`);
        }
      }
    } else {
      summaryText = 'SIDE BETS';
    }

    // 2. Pair Plus Side Bet (always evaluates on player's 3 cards even if folded or no Ante)
    let sideReturns = 0;
    if (pairPlusWager > 0) {
      const ppRes = evaluate3CardPairPlus(pCards, isUnfairMode, isRiggedMode);
      if (ppRes.win) {
        const winAmt = Math.round(pairPlusWager * ppRes.mult);
        sideReturns += pairPlusWager + winAmt;
        notes.push(`Pair Plus (${ppRes.name}): +${money(winAmt)}`);
      } else {
        notes.push(`Pair Plus: -${money(pairPlusWager)}`);
      }
    }

    // 3. 6-Card Bonus Side Bet (best 5-card poker hand from player 3 + dealer 3)
    if (sixCardWager > 0) {
      const sixRes = evaluate3CardSixCardBonus([...pCards, ...dCards], isUnfairMode, isRiggedMode);
      if (sixRes.win) {
        const winAmt = Math.round(sixCardWager * sixRes.mult);
        sideReturns += sixCardWager + winAmt;
        notes.push(`6-Card (${sixRes.name}): +${money(winAmt)}`);
      } else {
        notes.push(`6-Card: -${money(sixCardWager)}`);
      }
    }

    const mainInvested = anteWager + playWager;
    const sideInvested = pairPlusWager + sixCardWager;
    const totalInvested = mainInvested + sideInvested;
    const returns = Math.round(mainReturns + sideReturns);
    const mainNet = Math.round(mainReturns - mainInvested);
    const sideNet = Math.round(sideReturns - sideInvested);
    const netProfit = Math.round(returns - totalInvested);

    if (anteWager === 0) {
      summaryText = netProfit > 0 ? 'WIN' : netProfit < 0 ? 'LOSS' : 'PUSH';
    }

    return {
      pHand,
      dHand,
      dealerQualifies,
      returns,
      totalInvested,
      mainNet,
      sideNet,
      netProfit,
      notes,
      qualifyNote,
      summaryText,
    };
  };

  const revealTcpDealerCardsSequentially = (dCardsRaw, onComplete) => {
    const clean = dCardsRaw.map((c) => ({ ...c, hidden: false }));
    const firstAlreadyVisible = dCardsRaw[0] && !dCardsRaw[0].hidden;
    if (firstAlreadyVisible) {
      setTcpDealerCards([clean[0], { ...clean[1], hidden: true }, { ...clean[2], hidden: true }]);
      scheduleTcp(() => {
        setTcpDealerCards([clean[0], clean[1], { ...clean[2], hidden: true }]);
        scheduleTcp(() => {
          setTcpDealerCards([clean[0], clean[1], clean[2]]);
          scheduleTcp(() => onComplete(clean), 280);
        }, 320);
      }, 280);
      return;
    }
    setTcpDealerCards([{ ...clean[0], hidden: true }, { ...clean[1], hidden: true }, { ...clean[2], hidden: true }]);
    scheduleTcp(() => {
      setTcpDealerCards([clean[0], { ...clean[1], hidden: true }, { ...clean[2], hidden: true }]);
      scheduleTcp(() => {
        setTcpDealerCards([clean[0], clean[1], { ...clean[2], hidden: true }]);
        scheduleTcp(() => {
          setTcpDealerCards([clean[0], clean[1], clean[2]]);
          scheduleTcp(() => onComplete(clean), 280);
        }, 320);
      }, 320);
    }, 260);
  };

  const resolveTcpSoloShowdown = (pCards, dCardsRevealed, betsObj, isFold) => {
    const ev = evaluateTcpHandOutcome({
      pCards,
      dCards: dCardsRevealed,
      bets: betsObj,
      isFold,
      isUnfairMode: isUnfair,
      isRiggedMode: isRigged,
    });
    const startBal = tcpStartBankrollRef.current ?? bankroll;
    const newBal = Math.max(0, Math.round(startBal + ev.netProfit));
    updateSessionStats(ev.netProfit, newBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta: ev.mainNet,
      sideNetDelta: ev.sideNet,
      gameKey: 'threecard',
    });
    setTcpResultBanner({
      type: ev.netProfit > 0 ? 'win' : ev.netProfit < 0 ? 'loss' : 'push',
      netProfit: ev.netProfit,
      text: ev.summaryText,
      playerHandName: ev.pHand.name,
      dealerHandName: ev.dHand.name,
      qualifyNote: ev.qualifyNote,
      notes: ev.notes,
    });
    setTcpDealing(false);
    setTcpStage('showdown');
  };

  const finishTcpMpRound = (finalPlayersMap, dCardsRaw) => {
    setTcpDealing(true);
    revealTcpDealerCardsSequentially(dCardsRaw, (dRevealed) => {
      const dHand = evaluate3CardPokerHand(dRevealed);
      const dealerQualifies = isDealerQualifies3CP(dHand, isRigged);

      const roundResultsList = activeBettors.map((p) => {
        const pData = finalPlayersMap[p.id];
        if (!pData) {
          return {
            playerId: p.id,
            playerName: p.name,
            totalBet: 0,
            totalPayout: 0,
            mainPlaced: 0,
            mainReturns: 0,
            mainNet: 0,
            sidePlaced: 0,
            sideReturns: 0,
            sideNet: 0,
            netProfit: 0,
            summaryText: '0',
          };
        }
        const ev = evaluateTcpHandOutcome({
          pCards: pData.cards,
          dCards: dRevealed,
          bets: pData.bets,
          isFold: !!pData.folded,
          isUnfairMode: isUnfair,
          isRiggedMode: isRigged,
        });
        const mainPlaced = (pData.bets.ante || 0) + (pData.bets.play || 0);
        const sidePlaced = (pData.bets.pairPlus || 0) + (pData.bets.sixCard || 0);
        return {
          playerId: p.id,
          playerName: p.name,
          totalBet: ev.totalInvested,
          totalPayout: ev.returns,
          mainPlaced,
          mainReturns: ev.mainNet + mainPlaced,
          mainNet: ev.mainNet,
          sidePlaced,
          sideReturns: ev.sideNet + sidePlaced,
          sideNet: ev.sideNet,
          netProfit: ev.netProfit,
          summaryText: ev.summaryText,
        };
      });

      const tableNet = Math.round(roundResultsList.reduce((s, r) => s + r.netProfit, 0));
      const tableMainNet = Math.round(roundResultsList.reduce((s, r) => s + (r.mainNet || 0), 0));
      const tableSideNet = Math.round(roundResultsList.reduce((s, r) => s + (r.sideNet || 0), 0));
      const playerBreakdownNotes = roundResultsList.map(
        (r) => `${r.playerName}: ${r.summaryText} (${r.netProfit >= 0 ? `+${money(r.netProfit)}` : `-${money(Math.abs(r.netProfit))}`})`
      );

      setSessions((prev) => {
        const updated = prev.map((s) => {
          if (s.id === activeSessionId && s.mode === 'friends') {
            let dealerNetHouseChange = 0;
            const updatedPlayers = (s.players || []).map((p) => {
              const res = roundResultsList.find((r) => r.playerId === p.id);
              if (res) {
                const newBal = Math.max(0, Math.round(p.bankroll + res.netProfit));
                dealerNetHouseChange -= res.netProfit;
                const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                return {
                  ...p,
                  bankroll: newBal,
                  roundsPlayed: (p.roundsPlayed || 0) + 1,
                  biggestWin: Math.max(p.biggestWin || 0, res.netProfit > 0 ? res.netProfit : 0),
                  biggestLoss: Math.max(p.biggestLoss || 0, res.netProfit < 0 ? Math.abs(res.netProfit) : 0),
                  peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                  gameStats: addGameStatDelta(p.gameStats, 'threecard', res.mainNet || 0, res.sideNet || 0, 1),
                  chipHistory: [...pHist, newBal].slice(-200),
                  status: newBal <= 0 ? 'completed' : p.status || 'active',
                };
              }
              return p;
            });

            let finalPlayers = updatedPlayers;
            if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
              finalPlayers = updatedPlayers.map((p) => {
                if (p.name === s.assignedDealer) {
                  const newBal = Math.max(0, Math.round(p.bankroll + dealerNetHouseChange));
                  const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                  return {
                    ...p,
                    bankroll: newBal,
                    roundsPlayed: (p.roundsPlayed || 0) + 1,
                    biggestWin: Math.max(p.biggestWin || 0, dealerNetHouseChange > 0 ? dealerNetHouseChange : 0),
                    biggestLoss: Math.max(p.biggestLoss || 0, dealerNetHouseChange < 0 ? Math.abs(dealerNetHouseChange) : 0),
                    peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                    gameStats: addGameStatDelta(p.gameStats, 'threecard', -tableMainNet, -tableSideNet, 1),
                    chipHistory: [...dHist, newBal].slice(-200),
                  };
                }
                return p;
              });
            }

            const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
            const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

            return {
              ...s,
              players: finalPlayers,
              roundsPlayed: (s.roundsPlayed || 0) + 1,
              gameStats: addGameStatDelta(s.gameStats, 'threecard', tableMainNet, tableSideNet, 1),
              chipHistory: [...sessHist, totalGroupChips].slice(-400),
              lastPlayed: Date.now(),
            };
          }
          return s;
        });
        persistCasinoSessions(updated, activeSessionId);
        return updated;
      });

      setTcpResultBanner({
        type: tableNet > 0 ? 'win' : tableNet < 0 ? 'loss' : 'push',
        netProfit: tableNet,
        text: 'Table Showdown',
        playerHandName: '',
        dealerHandName: dHand.name,
        qualifyNote: `Dealer: ${dHand.name}${dealerQualifies ? '' : ' (No Qualify)'}`,
        notes: playerBreakdownNotes,
      });
      setTcpDealing(false);
      setTcpStage('showdown');
      scheduleTcp(() => {
        setMpRoundResults(roundResultsList);
        setMpStage('results');
      }, 1100);
    });
  };

  const advanceTcpMpTurn = (updatedMap) => {
    if (mpCurrentBetIndex + 1 < activeBettors.length) {
      const nextIdx = mpCurrentBetIndex + 1;
      const nextPlayer = activeBettors[nextIdx];
      const restored = nextPlayer
        ? getRestorableTcpBets(tcpLastBetsByPlayer[nextPlayer.id], nextPlayer.bankroll)
        : { bets: { ante: 0, pairPlus: 0, sixCard: 0, play: 0 }, texts: { ante: '0', pairPlus: '0', sixCard: '0' } };
      setMpCurrentBetIndex(nextIdx);
      setTcpBets(restored.bets);
      setTcpInputTexts(restored.texts);
      setTcpPlayerCards([]);
      setTcpCardsRevealed(false);
      setTcpStage('betting');
      return;
    }
    setTcpPlayerCards([]);
    setTcpCardsRevealed(false);
    finishTcpMpRound(updatedMap, tcpDealerCardsRef.current);
  };

  const handleDealTcp = () => {
    if (tcpDealing || tcpStage !== 'betting') return;
    const lowChip = currentTcpTier.chips[0];
    const rawAnte = parseBetInput(tcpInputTexts.ante) || tcpBets.ante || 0;
    const rawPairPlus = parseBetInput(tcpInputTexts.pairPlus) || tcpBets.pairPlus || 0;
    const rawSixCard = parseBetInput(tcpInputTexts.sixCard) || tcpBets.sixCard || 0;

    const normAnte = rawAnte > 0
      ? adjustBetToConstraints(rawAnte, {
          minBet: currentTcpTier.minBet,
          maxBet: currentTcpTier.maxBet,
          step: lowChip,
          maxBankroll: Math.floor(bankroll / 2),
        })
      : 0;
    const normPairPlus = rawPairPlus > 0
      ? adjustBetToConstraints(rawPairPlus, {
          minBet: lowChip,
          maxBet: getTcpBetMax('pairPlus'),
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - normAnte * 2),
        })
      : 0;
    const normSixCard = rawSixCard > 0
      ? adjustBetToConstraints(rawSixCard, {
          minBet: lowChip,
          maxBet: getTcpBetMax('sixCard'),
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - normAnte * 2 - normPairPlus),
        })
      : 0;

    const effectiveBets = { ante: normAnte, pairPlus: normPairPlus, sixCard: normSixCard, play: 0 };
    if (normAnte !== tcpBets.ante || normPairPlus !== tcpBets.pairPlus || normSixCard !== tcpBets.sixCard) {
      setTcpBets(effectiveBets);
      setTcpInputTexts({
        ante: normAnte > 0 ? money(normAnte) : '0',
        pairPlus: normPairPlus > 0 ? money(normPairPlus) : '0',
        sixCard: normSixCard > 0 ? money(normSixCard) : '0',
      });
    }

    const totalInitial = normAnte + normPairPlus + normSixCard;
    if (totalInitial <= 0) {
      setTcpError('Place an Ante, Pair Plus, or 6-Card Bonus bet to deal.');
      return;
    }
    if (normAnte * 2 + normPairPlus + normSixCard > bankroll) {
      setTcpError('Bankroll must cover Ante (+ matching Play) and side bets.');
      return;
    }

    clearTcpTimeouts();
    setTcpDealing(true);
    setTcpResultBanner(null);
    setTcpError('');
    tcpStartBankrollRef.current = bankroll;

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      setTcpLastBetsByPlayer((prev) => ({ ...prev, [pid]: { ...effectiveBets } }));
      const isFirst = Object.keys(tcpMpPlayersRef.current).length === 0;
      if (isFirst) {
        tcpDealerCardsRef.current = [];
        tcpMpPlayersRef.current = {};
        tcpDeckRef.current = create1DeckShoe();
      }
      const roundDeck = tcpDeckRef.current.length >= 8 ? [...tcpDeckRef.current] : create1DeckShoe();
      const dCards = (!isFirst && tcpDealerCardsRef.current.length === 3)
        ? tcpDealerCardsRef.current
        : [
            { ...drawUniqueTcpCard(roundDeck), hidden: !isAdvantage },
            { ...drawUniqueTcpCard(roundDeck), hidden: true },
            { ...drawUniqueTcpCard(roundDeck), hidden: true },
          ];
      if (isFirst || tcpDealerCardsRef.current.length !== 3) {
        dCards.forEach((c, idx) => { c.hidden = idx === 0 ? !isAdvantage : true; });
        tcpDealerCardsRef.current = dCards;
      }

      const p1 = drawUniqueTcpCard(roundDeck, dCards);
      const p2 = drawUniqueTcpCard(roundDeck, [...dCards, p1]);
      const p3 = drawUniqueTcpCard(roundDeck, [...dCards, p1, p2]);
      const entry = { bets: { ...effectiveBets }, cards: [p1, p2, p3], folded: false };
      const nextMap = { ...tcpMpPlayersRef.current, [pid]: entry };
      tcpMpPlayersRef.current = nextMap;
      tcpDeckRef.current = roundDeck;
      setTcpMpPlayers(nextMap);
      if (isFirst) setTcpDealerCards([]);
      setTcpPlayerCards([]);
      setTcpCardsRevealed(false);

      scheduleTcp(() => setTcpPlayerCards([{ ...p1, hidden: true }]), 150);
      if (isFirst) scheduleTcp(() => setTcpDealerCards([dCards[0]]), 280);
      scheduleTcp(() => setTcpPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }]), 410);
      if (isFirst) scheduleTcp(() => setTcpDealerCards([dCards[0], dCards[1]]), 540);
      if (isFirst) scheduleTcp(() => setTcpDealerCards(dCards), 670);
      scheduleTcp(() => {
        setTcpPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }, { ...p3, hidden: true }]);
        setTcpDealing(false);
        setTcpStage('decision');
      }, isFirst ? 800 : 670);
      return;
    }

    // SOLO DEAL
    setTcpLastBets({ ...effectiveBets });
    setTcpCardsRevealed(true);
    tcpDealerCardsRef.current = [];
    tcpMpPlayersRef.current = {};

    const deck = create1DeckShoe();
    const p1 = drawUniqueTcpCard(deck);
    const p2 = drawUniqueTcpCard(deck, [p1]);
    const p3 = drawUniqueTcpCard(deck, [p1, p2]);
    const d1 = { ...drawUniqueTcpCard(deck, [p1, p2, p3]), hidden: !isAdvantage };
    const d2 = { ...drawUniqueTcpCard(deck, [p1, p2, p3, d1]), hidden: true };
    const d3 = { ...drawUniqueTcpCard(deck, [p1, p2, p3, d1, d2]), hidden: true };
    tcpDealerCardsRef.current = [d1, d2, d3];
    tcpDeckRef.current = deck;

    setTcpPlayerCards([]);
    setTcpDealerCards([]);

    scheduleTcp(() => setTcpPlayerCards([p1]), 140);
    scheduleTcp(() => setTcpDealerCards([d1]), 260);
    scheduleTcp(() => setTcpPlayerCards([p1, p2]), 380);
    scheduleTcp(() => setTcpDealerCards([d1, d2]), 500);
    scheduleTcp(() => setTcpPlayerCards([p1, p2, p3]), 620);
    scheduleTcp(() => {
      setTcpDealerCards([d1, d2, d3]);
      if (effectiveBets.ante > 0) {
        setTcpDealing(false);
        setTcpStage('decision');
      } else {
        // Side-bets only: reveal dealer cards immediately for 6-Card Bonus & settle
        revealTcpDealerCardsSequentially([d1, d2, d3], (dRevealed) => {
          resolveTcpSoloShowdown([p1, p2, p3], dRevealed, effectiveBets, false);
        });
      }
    }, 740);
  };

  const handleShowTcpCards = () => {
    if (!isMultiplayer || tcpDealing) return;
    const pid = currentMpBettor?.id;
    const stored = pid && tcpMpPlayersRef.current[pid]?.cards ? tcpMpPlayersRef.current[pid].cards : tcpPlayerCards;
    setTcpPlayerCards(stored.map((c) => ({ ...c, hidden: false })));
    setTcpCardsRevealed(true);
  };

  const handleTcpPlay = () => {
    if (tcpDealing || tcpStage !== 'decision') return;
    if (isMultiplayer && !tcpCardsRevealed) return;
    const playWager = tcpBets.ante;
    if (playWager <= 0) return;
    if ((tcpBets.ante || 0) + (tcpBets.pairPlus || 0) + (tcpBets.sixCard || 0) + playWager > bankroll) {
      setTcpError(`Insufficient bankroll for Play (${money(playWager)})`);
      return;
    }
    setTcpError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...tcpMpPlayersRef.current,
        [pid]: {
          ...tcpMpPlayersRef.current[pid],
          bets: { ...tcpMpPlayersRef.current[pid].bets, play: playWager },
          folded: false,
        },
      };
      tcpMpPlayersRef.current = updatedMap;
      setTcpMpPlayers(updatedMap);
      setTcpBets((prev) => ({ ...prev, play: playWager }));
      advanceTcpMpTurn(updatedMap);
      return;
    }

    const updatedBets = { ...tcpBets, play: playWager };
    setTcpBets(updatedBets);
    setTcpDealing(true);
    revealTcpDealerCardsSequentially(tcpDealerCardsRef.current, (dRevealed) => {
      resolveTcpSoloShowdown(tcpPlayerCards, dRevealed, updatedBets, false);
    });
  };

  const handleTcpFold = () => {
    if (tcpDealing || tcpStage !== 'decision') return;
    if (isMultiplayer && !tcpCardsRevealed) return;
    setTcpError('');

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...tcpMpPlayersRef.current,
        [pid]: {
          ...tcpMpPlayersRef.current[pid],
          bets: { ...tcpMpPlayersRef.current[pid].bets, play: 0 },
          folded: true,
        },
      };
      tcpMpPlayersRef.current = updatedMap;
      setTcpMpPlayers(updatedMap);
      advanceTcpMpTurn(updatedMap);
      return;
    }

    const updatedBets = { ...tcpBets, play: 0 };
    setTcpBets(updatedBets);
    setTcpDealing(true);
    revealTcpDealerCardsSequentially(tcpDealerCardsRef.current, (dRevealed) => {
      resolveTcpSoloShowdown(tcpPlayerCards, dRevealed, updatedBets, true);
    });
  };

  const handleTcpPassNext = () => {
    if (tcpDealing || tcpStage !== 'decision' || !isMultiplayer || !tcpCardsRevealed) return;
    advanceTcpMpTurn(tcpMpPlayersRef.current);
  };

  const handleNextTcpHand = () => {
    if (tcpDealing) return;
    clearTcpTimeouts();
    tcpDeckRef.current = [];
    tcpDealerCardsRef.current = [];
    tcpMpPlayersRef.current = {};
    setTcpStage('betting');
    setTcpResultBanner(null);
    setTcpPlayerCards([]);
    setTcpDealerCards([]);
    setTcpError('');
    const restored = getRestorableTcpBets(tcpLastBets, bankroll);
    setTcpBets(restored.bets);
    setTcpInputTexts(restored.texts);
  };

  // ==========================================
  // CARIBBEAN STUD POKER STATE & HANDLERS
  // ==========================================
  const currentCspTier = currentTcpTier;
  const [cspSelectedChip, setCspSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentTcpTier.chips[0]));
  const [cspBets, setCspBets] = useState({ ante: 0, raise: 0 });
  const [cspLastBets, setCspLastBets] = useState({ ante: 0 });
  const [cspInputTexts, setCspInputTexts] = useState({ ante: '0' });
  const [cspStage, setCspStage] = useState('betting'); // 'betting' | 'decision' | 'showdown'
  const [cspPlayerCards, setCspPlayerCards] = useState(/** @type {any[]} */ ([]));
  const [cspDealerCards, setCspDealerCards] = useState(/** @type {any[]} */ ([]));
  const [cspDealing, setCspDealing] = useState(false);
  const [cspResultBanner, setCspResultBanner] = useState(/** @type {any} */ (null));
  const [cspError, setCspError] = useState('');

  const getCspMaxAnte = () => Math.floor(Math.max(0, bankroll) / 3);

  const handleAddCspChip = (betType, chipVal) => {
    if (cspStage !== 'betting' || cspDealing) return;
    if (betType !== 'ante') return;
    if (cspSelectedChip === 'clear' || chipVal === 'clear') {
      handleClearCspBet('ante');
      return;
    }
    const lowChip = currentCspTier.chips[0];
    const useMax = chipVal === 'max' || cspSelectedChip === 'max';
    const maxAnte = getCspMaxAnte();
    const rawTarget = useMax ? maxAnte : (cspBets.ante || 0) + (Number(chipVal) || 0);
    const next = adjustBetToConstraints(rawTarget, {
      minBet: currentCspTier.minBet,
      maxBet: currentCspTier.maxBet,
      step: lowChip,
      maxBankroll: maxAnte,
    });
    if (next <= 0) return;
    setCspBets((prev) => ({ ...prev, ante: next }));
    setCspInputTexts({ ante: money(next) });
    setCspError('');
  };

  const handleCspInputChange = (betType, text) => {
    if (cspStage !== 'betting' || cspDealing || betType !== 'ante') return;
    const rawVal = Math.max(0, parseBetInput(text));
    const val = Math.min(rawVal, getCspMaxAnte());
    setCspBets((prev) => ({ ...prev, ante: val }));
    setCspInputTexts({ ante: text });
    setCspError('');
  };

  const handleCspInputBlur = (betType) => {
    if (cspStage !== 'betting' || cspDealing || betType !== 'ante') return;
    const lowChip = currentCspTier.chips[0];
    const rawVal = parseBetInput(cspInputTexts.ante);
    if (rawVal <= 0) {
      setCspBets((prev) => ({ ...prev, ante: 0 }));
      setCspInputTexts({ ante: '0' });
      return;
    }
    const adj = adjustBetToConstraints(rawVal, {
      minBet: currentCspTier.minBet,
      maxBet: currentCspTier.maxBet,
      step: lowChip,
      maxBankroll: getCspMaxAnte(),
    });
    setCspBets((prev) => ({ ...prev, ante: adj }));
    setCspInputTexts({ ante: adj > 0 ? money(adj) : '0' });
  };

  const handleClearCspBet = (betType) => {
    if (cspStage !== 'betting' || cspDealing) return;
    if (betType === 'ante') {
      setCspBets((prev) => ({ ...prev, ante: 0 }));
      setCspInputTexts({ ante: '0' });
      setCspError('');
    }
  };

  const handleClearAllCspBets = () => {
    if (cspStage !== 'betting' || cspDealing) return;
    setCspBets({ ante: 0, raise: 0 });
    setCspInputTexts({ ante: '0' });
    setCspError('');
  };

  const handleRebetCsp = () => {
    if (cspStage !== 'betting' || cspDealing) return;
    const ante = Math.max(0, Math.round(cspLastBets.ante || 0));
    if (ante <= 0) return;
    if (ante * 3 > bankroll) {
      setCspError('Insufficient bankroll for Same Bet.');
      return;
    }
    setCspBets({ ante, raise: 0 });
    setCspInputTexts({ ante: money(ante) });
    setCspError('');
  };

  const resolveCspSoloShowdown = (pCards, dCards, bets, isFold) => {
    const revealed = dCards.map((c) => ({ ...c, hidden: false }));
    const res = evaluateCaribbeanStud({
      playerCards: pCards,
      dealerCards: revealed,
      ante: bets.ante,
      raise: bets.raise,
      isFold,
      isUnfairMode: isUnfair,
      isRiggedMode: isRigged,
      isAdvantageMode: isAdvantage,
      format: money,
    });
    // Flip each hole card in turn (only the exposed cards start face up), then settle.
    const firstHidden = dCards.findIndex((c) => c.hidden);
    const visibleIdx = firstHidden === -1 ? dCards.length - 1 : firstHidden - 1;
    const revealAt = (idx) => setCspDealerCards(dCards.slice(0, idx + 1).map((c) => ({ ...c, hidden: false })));
    const REVEAL_MS = 130;
    revealAt(visibleIdx);
    let elapsed = 0;
    for (let idx = visibleIdx + 1; idx < dCards.length; idx += 1) {
      elapsed += REVEAL_MS;
      setTimeout(() => revealAt(idx), elapsed);
    }
    setTimeout(() => {
      const newBal = Math.max(0, bankroll + res.netProfit);
      updateSessionStats(res.netProfit, newBal, {
        checkBust: true,
        incrementRound: true,
        mainNetDelta: res.mainNet,
        sideNetDelta: res.sideNet,
        gameKey: 'caribbeanstud',
      });
      setCspResultBanner({
        text: `${res.summaryText} · ${res.pHand.name} vs ${res.dHand.name}`,
        netProfit: res.netProfit,
        qualifyNote: res.qualifyNote,
        notes: res.notes,
      });
      setCspStage('showdown');
      setCspDealing(false);
    }, elapsed + REVEAL_MS);
  };

  const handleDealCsp = () => {
    if (cspDealing || cspStage !== 'betting') return;
    const lowChip = currentCspTier.chips[0];
    const rawAnte = parseBetInput(cspInputTexts.ante) || cspBets.ante || 0;
    const normAnte = rawAnte > 0
      ? adjustBetToConstraints(rawAnte, {
          minBet: currentCspTier.minBet,
          maxBet: currentCspTier.maxBet,
          step: lowChip,
          maxBankroll: Math.floor(bankroll / 3),
        })
      : 0;

    if (normAnte <= 0) {
      setCspError(`Place an Ante of at least ${money(currentCspTier.minBet)} to deal.`);
      return;
    }
    if (normAnte * 3 > bankroll) {
      setCspError('Bankroll must cover the Ante and the 2x Raise.');
      return;
    }

    setCspBets({ ante: normAnte, raise: 0 });
    setCspInputTexts({ ante: money(normAnte) });
    setCspLastBets({ ante: normAnte });
    setCspError('');
    setCspResultBanner(null);
    setCspDealing(true);

    const deck = create1DeckShoe();
    const pCards = [deck.pop(), deck.pop(), deck.pop(), deck.pop(), deck.pop()];
    const dCards = [deck.pop(), deck.pop(), deck.pop(), deck.pop(), deck.pop()].map((c, idx) => ({
      ...c,
      // Advantage mode exposes the dealer's first two cards instead of one.
      hidden: isAdvantage ? idx >= 2 : idx !== 0,
    }));

    setCspDealerCards([]);
    dealOneByOne(pCards, setCspPlayerCards, () => {
      setCspDealerCards(dCards);
      setCspDealing(false);
      setCspStage('decision');
    });
  };

  const handleCspRaise = () => {
    if (cspDealing || cspStage !== 'decision') return;
    const raise = (cspBets.ante || 0) * 2;
    if (raise <= 0) return;
    if ((cspBets.ante || 0) + raise > bankroll) {
      setCspError(`Insufficient bankroll for the Raise (${money(raise)})`);
      return;
    }
    const updated = { ...cspBets, raise };
    setCspBets(updated);
    setCspError('');
    setCspDealing(true);
    setTimeout(() => resolveCspSoloShowdown(cspPlayerCards, cspDealerCards, updated, false), 420);
  };

  const handleCspFold = () => {
    if (cspDealing || cspStage !== 'decision') return;
    const updated = { ...cspBets, raise: 0 };
    setCspBets(updated);
    setCspError('');
    setCspDealing(true);
    setTimeout(() => resolveCspSoloShowdown(cspPlayerCards, cspDealerCards, updated, true), 420);
  };

  const handleNextCspHand = () => {
    if (cspDealing) return;
    setCspStage('betting');
    setCspResultBanner(null);
    setCspPlayerCards([]);
    setCspDealerCards([]);
    setCspError('');
    const ante = Math.max(0, Math.round(cspLastBets.ante || 0));
    if (ante > 0 && ante * 3 <= bankroll) {
      setCspBets({ ante, raise: 0 });
      setCspInputTexts({ ante: money(ante) });
    } else {
      setCspBets({ ante: 0, raise: 0 });
      setCspInputTexts({ ante: '0' });
    }
  };

  // ==========================================
  // DJ WILD POKER STATE & HANDLERS
  // ==========================================
  const currentDjTier = currentTcpTier;
  const [djSelectedChip, setDjSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentTcpTier.chips[0]));
  const [djBets, setDjBets] = useState({ ante: 0, blind: 0, trips: 0, badBeat: 0, play: 0 });
  const [djLastBets, setDjLastBets] = useState({ ante: 0, trips: 0, badBeat: 0 });
  const [djInputTexts, setDjInputTexts] = useState({ ante: '0', trips: '0', badBeat: '0' });
  const [djStage, setDjStage] = useState('betting'); // 'betting' | 'decision' | 'showdown'
  const [djPlayerCards, setDjPlayerCards] = useState(/** @type {any[]} */ ([]));
  const [djDealerCards, setDjDealerCards] = useState(/** @type {any[]} */ ([]));
  const [djDealing, setDjDealing] = useState(false);
  const [djResultBanner, setDjResultBanner] = useState(/** @type {any} */ (null));
  const [djError, setDjError] = useState('');

  // Trips is capped at 50% of the table maximum, the Two-Way Bad Beat at 25%.
  const djSideMax = (betType) => sideBetCap(currentDjTier, betType === 'trips' ? 50 : 25);
  const djTotalSide = () => (djBets.trips || 0) + (djBets.badBeat || 0);
  // Ante, Blind (equal to the Ante) and the 2x Play must all be covered.
  const getDjMaxAnte = () => Math.floor(Math.max(0, bankroll - djTotalSide()) / 4);

  const withDjBlind = (bets) => ({ ...bets, blind: bets.ante || 0 });
  // Ante ceiling also has to leave room for the side bets already on the felt.
  const getDjMaxAnteCapped = () => Math.max(0, Math.min(currentDjTier.maxBet, getDjMaxAnte()));

  const handleAddDjChip = (betType, chipVal) => {
    if (djStage !== 'betting' || djDealing) return;
    if (betType === 'blind') return;
    if (djSelectedChip === 'clear' || chipVal === 'clear') {
      handleClearDjBet(betType);
      return;
    }
    const lowChip = currentDjTier.chips[0];
    const useMax = chipVal === 'max' || djSelectedChip === 'max';
    if (betType === 'ante') {
      const maxAnte = getDjMaxAnteCapped();
      const rawTarget = useMax ? maxAnte : (djBets.ante || 0) + (Number(chipVal) || 0);
      const next = adjustBetToConstraints(rawTarget, {
        minBet: currentDjTier.minBet,
        maxBet: currentDjTier.maxBet,
        step: lowChip,
        maxBankroll: maxAnte,
      });
      if (next <= 0) return;
      setDjBets((prev) => withDjBlind({ ...prev, ante: next }));
      setDjInputTexts((prev) => ({ ...prev, ante: money(next) }));
    } else {
      const sideCap = djSideMax(betType);
      const maxSide = Math.max(0, Math.min(sideCap, bankroll - (djBets.ante || 0) * 4 - (betType === 'trips' ? djBets.badBeat || 0 : djBets.trips || 0)));
      const rawTarget = useMax ? maxSide : (djBets[betType] || 0) + (Number(chipVal) || 0);
      const next = adjustBetToConstraints(rawTarget, {
        minBet: lowChip,
        maxBet: sideCap,
        step: lowChip,
        maxBankroll: maxSide,
      });
      if (next <= 0) return;
      setDjBets((prev) => ({ ...prev, [betType]: next }));
      setDjInputTexts((prev) => ({ ...prev, [betType]: money(next) }));
    }
    setDjError('');
  };

  const handleDjInputChange = (betType, text) => {
    if (djStage !== 'betting' || djDealing) return;
    const rawVal = Math.max(0, parseBetInput(text));
    if (betType === 'ante') {
      const val = Math.min(rawVal, getDjMaxAnteCapped());
      setDjBets((prev) => withDjBlind({ ...prev, ante: val }));
      setDjInputTexts((prev) => ({ ...prev, ante: text }));
    } else {
      const maxSide = Math.max(0, bankroll - (djBets.ante || 0) * 4 - (betType === 'trips' ? djBets.badBeat || 0 : djBets.trips || 0));
      const val = Math.min(rawVal, djSideMax(betType), maxSide);
      setDjBets((prev) => ({ ...prev, [betType]: val }));
      setDjInputTexts((prev) => ({ ...prev, [betType]: text }));
    }
    setDjError('');
  };

  const handleDjInputBlur = (betType) => {
    if (djStage !== 'betting' || djDealing) return;
    const lowChip = currentDjTier.chips[0];
    const rawVal = parseBetInput(djInputTexts[betType]);
    if (rawVal <= 0) {
      setDjBets((prev) => withDjBlind({ ...prev, [betType]: 0 }));
      setDjInputTexts((prev) => ({ ...prev, [betType]: '0' }));
      return;
    }
    if (betType === 'ante') {
      const adj = adjustBetToConstraints(rawVal, {
        minBet: currentDjTier.minBet,
        maxBet: currentDjTier.maxBet,
        step: lowChip,
        maxBankroll: getDjMaxAnteCapped(),
      });
      setDjBets((prev) => withDjBlind({ ...prev, ante: adj }));
      setDjInputTexts((prev) => ({ ...prev, ante: adj > 0 ? money(adj) : '0' }));
    } else {
      const adj = adjustBetToConstraints(rawVal, {
        minBet: lowChip,
        maxBet: djSideMax(betType),
        step: lowChip,
        maxBankroll: Math.max(0, bankroll - (djBets.ante || 0) * 4 - (betType === 'trips' ? djBets.badBeat || 0 : djBets.trips || 0)),
      });
      setDjBets((prev) => ({ ...prev, [betType]: adj }));
      setDjInputTexts((prev) => ({ ...prev, [betType]: adj > 0 ? money(adj) : '0' }));
    }
  };

  const handleClearDjBet = (betType) => {
    if (djStage !== 'betting' || djDealing) return;
    setDjBets((prev) => withDjBlind({ ...prev, [betType]: 0 }));
    setDjInputTexts((prev) => ({ ...prev, [betType]: '0' }));
    setDjError('');
  };

  const handleClearAllDjBets = () => {
    if (djStage !== 'betting' || djDealing) return;
    setDjBets({ ante: 0, blind: 0, trips: 0, badBeat: 0, play: 0 });
    setDjInputTexts({ ante: '0', trips: '0', badBeat: '0' });
    setDjError('');
  };

  const handleRebetDj = () => {
    if (djStage !== 'betting' || djDealing) return;
    const ante = Math.max(0, Math.round(djLastBets.ante || 0));
    const trips = Math.max(0, Math.round(djLastBets.trips || 0));
    const badBeat = Math.max(0, Math.round(djLastBets.badBeat || 0));
    if (ante <= 0) return;
    if (ante * 4 + trips + badBeat > bankroll) {
      setDjError('Insufficient bankroll for Same Bet.');
      return;
    }
    setDjBets({ ante, blind: ante, trips, badBeat, play: 0 });
    setDjInputTexts({ ante: money(ante), trips: trips > 0 ? money(trips) : '0', badBeat: badBeat > 0 ? money(badBeat) : '0' });
    setDjError('');
  };

  const resolveDjSoloShowdown = (pCards, dCards, bets, isFold) => {
    const revealed = dCards.map((c) => ({ ...c, hidden: false }));
    const res = evaluateDjWild({
      playerCards: pCards,
      dealerCards: revealed,
      ante: bets.ante,
      blind: bets.blind,
      play: bets.play,
      trips: bets.trips,
      badBeat: bets.badBeat,
      isFold,
      isUnfairMode: isUnfair,
      isRiggedMode: isRigged,
      format: money,
    });
    // Reveal the dealer one card at a time, then settle.
    const REVEAL_MS = 110;
    const alreadyVisible = dCards.reduce((count, card) => count + (card.hidden ? 0 : 1), 0);
    let shown = Math.max(1, alreadyVisible);
    setDjDealerCards(dCards.slice(0, shown).map((c) => ({ ...c, hidden: false })));
    for (let idx = shown; idx < dCards.length; idx += 1) {
      const upTo = idx + 1;
      setTimeout(() => {
        setDjDealerCards(dCards.slice(0, upTo).map((c) => ({ ...c, hidden: false })));
      }, REVEAL_MS * (upTo - shown));
    }
    setTimeout(() => {
      const newBal = Math.max(0, bankroll + res.netProfit);
      updateSessionStats(res.netProfit, newBal, {
        checkBust: true,
        incrementRound: true,
        mainNetDelta: res.mainNet,
        sideNetDelta: res.sideNet,
        gameKey: 'djwild',
      });
      setDjResultBanner({
        text: `${res.summaryText} · ${res.pHand.name} vs ${res.dHand.name}`,
        handNote: `${res.pHand.isNatural ? 'Natural · ' : ''}${res.pHand.hasWild ? 'Wild hand' : 'No wilds'}`,
        netProfit: res.netProfit,
        notes: res.notes,
      });
      setDjStage('showdown');
      setDjDealing(false);
    }, REVEAL_MS * (dCards.length - shown) + 240);
  };

  const handleDealDj = () => {
    if (djDealing || djStage !== 'betting') return;
    const lowChip = currentDjTier.chips[0];
    const rawAnte = parseBetInput(djInputTexts.ante) || djBets.ante || 0;
    const rawTrips = parseBetInput(djInputTexts.trips) || djBets.trips || 0;
    const rawBadBeat = parseBetInput(djInputTexts.badBeat) || djBets.badBeat || 0;
    const normAnte = rawAnte > 0
      ? adjustBetToConstraints(rawAnte, {
          minBet: currentDjTier.minBet,
          maxBet: currentDjTier.maxBet,
          step: lowChip,
          maxBankroll: Math.floor(bankroll / 4),
        })
      : 0;
    if (normAnte <= 0) {
      setDjError(`Place an Ante of at least ${money(currentDjTier.minBet)} to deal.`);
      return;
    }
    const normTrips = rawTrips > 0
      ? adjustBetToConstraints(rawTrips, { minBet: lowChip, maxBet: djSideMax('trips'), step: lowChip, maxBankroll: Math.max(0, bankroll - normAnte * 4) })
      : 0;
    const normBadBeat = rawBadBeat > 0
      ? adjustBetToConstraints(rawBadBeat, { minBet: lowChip, maxBet: djSideMax('badBeat'), step: lowChip, maxBankroll: Math.max(0, bankroll - normAnte * 4 - normTrips) })
      : 0;
    if (normAnte * 4 + normTrips + normBadBeat > bankroll) {
      setDjError('Bankroll must cover the Ante, the matching Blind, the 2x Play and the side bets.');
      return;
    }

    const bets = { ante: normAnte, blind: normAnte, trips: normTrips, badBeat: normBadBeat, play: 0 };
    setDjBets(bets);
    setDjInputTexts({ ante: money(normAnte), trips: normTrips > 0 ? money(normTrips) : '0', badBeat: normBadBeat > 0 ? money(normBadBeat) : '0' });
    setDjLastBets({ ante: normAnte, trips: normTrips, badBeat: normBadBeat });
    setDjError('');
    setDjResultBanner(null);
    setDjDealing(true);

    const shoe = createDjWildShoe({ includeJoker: !isRigged, secondJoker: isAdvantage });
    const pCards = [shoe.pop(), shoe.pop(), shoe.pop(), shoe.pop(), shoe.pop()];
    const dCards = [shoe.pop(), shoe.pop(), shoe.pop(), shoe.pop(), shoe.pop()].map((c, idx) => ({
      ...c,
      hidden: isAdvantage ? idx !== 0 : true,
    }));

    setDjDealerCards([]);
    dealOneByOne(pCards, setDjPlayerCards, () => {
      setDjDealerCards(dCards);
      setDjDealing(false);
      setDjStage('decision');
    });
  };

  const handleDjPlay = () => {
    if (djDealing || djStage !== 'decision') return;
    const play = (djBets.ante || 0) * 2;
    if (play <= 0) return;
    if ((djBets.ante || 0) + (djBets.blind || 0) + play + djTotalSide() > bankroll) {
      setDjError(`Insufficient bankroll for the Play wager (${money(play)})`);
      return;
    }
    const updated = { ...djBets, play };
    setDjBets(updated);
    setDjError('');
    setDjDealing(true);
    setTimeout(() => resolveDjSoloShowdown(djPlayerCards, djDealerCards, updated, false), 380);
  };

  const handleDjFold = () => {
    if (djDealing || djStage !== 'decision') return;
    const updated = { ...djBets, play: 0 };
    setDjBets(updated);
    setDjError('');
    setDjDealing(true);
    setTimeout(() => resolveDjSoloShowdown(djPlayerCards, djDealerCards, updated, true), 380);
  };

  const handleNextDjHand = () => {
    if (djDealing) return;
    setDjStage('betting');
    setDjResultBanner(null);
    setDjPlayerCards([]);
    setDjDealerCards([]);
    setDjError('');
    const ante = Math.max(0, Math.round(djLastBets.ante || 0));
    const trips = Math.max(0, Math.round(djLastBets.trips || 0));
    const badBeat = Math.max(0, Math.round(djLastBets.badBeat || 0));
    if (ante > 0 && ante * 4 + trips + badBeat <= bankroll) {
      setDjBets({ ante, blind: ante, trips, badBeat, play: 0 });
      setDjInputTexts({ ante: money(ante), trips: trips > 0 ? money(trips) : '0', badBeat: badBeat > 0 ? money(badBeat) : '0' });
    } else {
      setDjBets({ ante: 0, blind: 0, trips: 0, badBeat: 0, play: 0 });
      setDjInputTexts({ ante: '0', trips: '0', badBeat: '0' });
    }
  };

  // ==========================================
  // CRAZY 4 POKER HANDLERS
  // ==========================================
  const currentC4Tier = currentTcpTier;
  const [c4SelectedChip, setC4SelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentC4Tier.chips[0]));
  const [c4Bets, setC4Bets] = useState({ ante: 0, superBonus: 0, queensUp: 0, diamondz: 0, play: 0 });
  const [c4LastBets, setC4LastBets] = useState({ ante: 0, queensUp: 0, diamondz: 0 });
  const [c4InputTexts, setC4InputTexts] = useState({ ante: '0', superBonus: '0', queensUp: '0', diamondz: '0', play: '0' });
  const [c4Stage, setC4Stage] = useState(/** @type {'betting' | 'decision' | 'showdown'} */ ('betting'));
  const [c4PlayerCards, setC4PlayerCards] = useState(/** @type {any[]} */ ([]));
  const [c4DealerCards, setC4DealerCards] = useState(/** @type {any[]} */ ([]));
  const [c4Dealing, setC4Dealing] = useState(false);
  const [c4ResultBanner, setC4ResultBanner] = useState(/** @type {any} */ (null));
  const [c4Error, setC4Error] = useState('');
  // Queens Up and DiamondZ are each capped at half the table maximum.
  const c4QueensUpMax = Math.min(currentC4Tier.maxBet, Math.round(currentC4Tier.maxBet / 2));
  const c4DiamondzMax = c4QueensUpMax;

  // Super Bonus is mandatory and always matches the Ante, so both move together.
  const applyC4Ante = React.useCallback((nextAnte) => {
    const ante = Math.max(0, Math.round(nextAnte || 0));
    setC4Bets((prev) => ({ ...prev, ante, superBonus: ante }));
    setC4InputTexts((prev) => ({ ...prev, ante: ante > 0 ? money(ante) : '0', superBonus: ante > 0 ? money(ante) : '0' }));
  }, [money]);

  const c4MaxAnte = () => {
    const half = Math.floor((bankroll - (c4Bets.queensUp || 0) - (c4Bets.diamondz || 0)) / 2);
    return Math.max(0, Math.min(currentC4Tier.maxBet, half));
  };

  const handleAddC4Chip = (betType, chipVal) => {
    if (c4Dealing || c4Stage !== 'betting') return;
    setC4Error('');
    if (betType === 'ante' || betType === 'superBonus') {
      if (chipVal === 'clear') return applyC4Ante(0);
      if (chipVal === 'max') return applyC4Ante(c4MaxAnte());
      return applyC4Ante(Math.min((c4Bets.ante || 0) + chipVal, c4MaxAnte()));
    }
    if (betType === 'queensUp' || betType === 'diamondz') {
      if (chipVal === 'clear') {
        setC4Bets((prev) => ({ ...prev, [betType]: 0 }));
        setC4InputTexts((prev) => ({ ...prev, [betType]: '0' }));
        return;
      }
      const otherSide = betType === 'queensUp' ? (c4Bets.diamondz || 0) : (c4Bets.queensUp || 0);
      const maxLim = betType === 'queensUp' ? c4QueensUpMax : c4DiamondzMax;
      const cap = Math.max(0, Math.min(maxLim, bankroll - (c4Bets.ante || 0) * 2 - otherSide));
      if (chipVal === 'max') {
        setC4Bets((prev) => ({ ...prev, [betType]: cap }));
        setC4InputTexts((prev) => ({ ...prev, [betType]: cap > 0 ? money(cap) : '0' }));
        return;
      }
      const next = Math.min((c4Bets[betType] || 0) + chipVal, cap);
      setC4Bets((prev) => ({ ...prev, [betType]: next }));
      setC4InputTexts((prev) => ({ ...prev, [betType]: next > 0 ? money(next) : '0' }));
    }
  };

  const handleC4InputChange = (betType, text) => {
    if (betType === 'ante' || betType === 'superBonus') {
      setC4InputTexts((prev) => ({ ...prev, ante: text, superBonus: text }));
      return;
    }
    setC4InputTexts((prev) => ({ ...prev, [betType]: text }));
  };

  const handleC4InputBlur = (betType) => {
    const lowChip = currentC4Tier.chips[0];
    const raw = parseBetInput(c4InputTexts[betType]) || 0;
    if (betType === 'ante' || betType === 'superBonus') {
      const next = raw > 0
        ? adjustBetToConstraints(raw, {
            minBet: currentC4Tier.minBet,
            maxBet: currentC4Tier.maxBet,
            step: lowChip,
            maxBankroll: Math.max(0, Math.floor((bankroll - (c4Bets.queensUp || 0) - (c4Bets.diamondz || 0)) / 2)),
          })
        : 0;
      applyC4Ante(next);
      return;
    }
    if (betType === 'queensUp' || betType === 'diamondz') {
      const otherSide = betType === 'queensUp' ? (c4Bets.diamondz || 0) : (c4Bets.queensUp || 0);
      const maxLim = betType === 'queensUp' ? c4QueensUpMax : c4DiamondzMax;
      const cap = Math.max(0, Math.min(maxLim, bankroll - (c4Bets.ante || 0) * 2 - otherSide));
      const next = raw > 0
        ? adjustBetToConstraints(raw, { minBet: lowChip, maxBet: cap, step: lowChip, maxBankroll: cap })
        : 0;
      setC4Bets((prev) => ({ ...prev, [betType]: next }));
      setC4InputTexts((prev) => ({ ...prev, [betType]: next > 0 ? money(next) : '0' }));
    }
  };

  const handleClearC4Bet = (betType) => {
    if (c4Dealing || c4Stage !== 'betting') return;
    if (betType === 'ante' || betType === 'superBonus') {
      applyC4Ante(0);
      return;
    }
    setC4Bets((prev) => ({ ...prev, [betType]: 0 }));
    setC4InputTexts((prev) => ({ ...prev, [betType]: '0' }));
  };

  const handleClearAllC4Bets = () => {
    if (c4Dealing || c4Stage !== 'betting') return;
    setC4Bets({ ante: 0, superBonus: 0, queensUp: 0, diamondz: 0, play: 0 });
    setC4InputTexts({ ante: '0', superBonus: '0', queensUp: '0', diamondz: '0', play: '0' });
    setC4Error('');
  };

  const handleRebetC4 = () => {
    if (c4Dealing || c4Stage !== 'betting') return;
    const ante = Math.max(0, Math.round(c4LastBets.ante || 0));
    const queensUp = Math.max(0, Math.min(Math.round(c4LastBets.queensUp || 0), Math.max(0, bankroll - ante * 2)));
    const diamondz = Math.max(0, Math.min(Math.round(c4LastBets.diamondz || 0), Math.max(0, bankroll - ante * 2 - queensUp)));
    if (ante <= 0 || ante * 2 + queensUp + diamondz > bankroll) {
      applyC4Ante(0);
      return;
    }
    setC4Bets({ ante, superBonus: ante, queensUp, diamondz, play: 0 });
    setC4InputTexts({
      ante: money(ante),
      superBonus: money(ante),
      queensUp: queensUp > 0 ? money(queensUp) : '0',
      diamondz: diamondz > 0 ? money(diamondz) : '0',
      play: '0',
    });
    setC4Error('');
  };

  const [bjSwitchPhase, setBjSwitchPhase] = useState('betting');
  const [ddmPhase, setDdmPhase] = useState('betting');
  const recordDdmRound = (net, mainNet, sideNet) => {
    const newBal = Math.max(0, bankroll + net);
    updateSessionStats(net, newBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta: mainNet,
      sideNetDelta: sideNet,
      gameKey: 'doubledownmadness',
    });
  };
  const recordBjSwitchRound = (net, mainNet, sideNet) => {
    const newBal = Math.max(0, bankroll + net);
    updateSessionStats(net, newBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta: mainNet,
      sideNetDelta: sideNet,
      gameKey: 'blackjackswitch',
    });
  };

  const resolveC4SoloShowdown = (pCards, dCards, bets, isFold) => {
    const revealed = dCards.map((c) => ({ ...c, hidden: false }));
    const settle = () => {
    const res = evaluateCrazy4({
      playerCards: pCards,
      dealerCards: revealed,
      ante: bets.ante,
      superBonus: bets.superBonus,
      queensUp: bets.queensUp,
      diamondz: bets.diamondz,
      play: bets.play,
      isFold,
      isUnfairMode: isUnfair,
      isRiggedMode: isRigged,
      isAdvantageMode: isAdvantage,
      format: money,
    });
    const newBal = Math.max(0, bankroll + res.netProfit);
    updateSessionStats(res.netProfit, newBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta: res.mainNet,
      sideNetDelta: res.sideNet,
      gameKey: 'crazy4poker',
    });
    setC4ResultBanner({
      text: `${res.summaryText} · ${res.pHand.name} vs ${res.dHand.name}`,
      netProfit: res.netProfit,
      diamondCount: res.diamondCount,
      qualifyNote: res.qualifyNote,
      notes: res.notes,
    });
    setC4Stage('showdown');
    setC4Dealing(false);
    };

    dealOneByOne(revealed, setC4DealerCards, settle);
  };

  const handleDealC4 = () => {
    if (c4Dealing || c4Stage !== 'betting') return;
    const lowChip = currentC4Tier.chips[0];
    const rawAnte = parseBetInput(c4InputTexts.ante) || c4Bets.ante || 0;
    const rawQueensUp = parseBetInput(c4InputTexts.queensUp) || c4Bets.queensUp || 0;
    const rawDiamondz = parseBetInput(c4InputTexts.diamondz) || c4Bets.diamondz || 0;
    const normAnte = rawAnte > 0
      ? adjustBetToConstraints(rawAnte, {
          minBet: currentC4Tier.minBet,
          maxBet: currentC4Tier.maxBet,
          step: lowChip,
          maxBankroll: Math.min(currentC4Tier.maxBet, Math.floor(bankroll / 2)),
        })
      : 0;
    const normQueensUp = rawQueensUp > 0
      ? adjustBetToConstraints(rawQueensUp, {
          minBet: lowChip,
          maxBet: c4QueensUpMax,
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - normAnte * 2),
        })
      : 0;
    const normDiamondz = rawDiamondz > 0
      ? adjustBetToConstraints(rawDiamondz, {
          minBet: lowChip,
          maxBet: c4DiamondzMax,
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - normAnte * 2 - normQueensUp),
        })
      : 0;

    if (normAnte <= 0) {
      setC4Error(`Place an Ante of at least ${money(currentC4Tier.minBet)} to deal.`);
      return;
    }
    if (normAnte * 2 + normQueensUp + normDiamondz > bankroll) {
      setC4Error('Bankroll must cover your Ante, matching Super Bonus, and side bets.');
      return;
    }

    setC4Bets({ ante: normAnte, superBonus: normAnte, queensUp: normQueensUp, diamondz: normDiamondz, play: 0 });
    setC4InputTexts({
      ante: money(normAnte),
      superBonus: money(normAnte),
      queensUp: normQueensUp > 0 ? money(normQueensUp) : '0',
      diamondz: normDiamondz > 0 ? money(normDiamondz) : '0',
      play: '0',
    });
    setC4LastBets({ ante: normAnte, queensUp: normQueensUp, diamondz: normDiamondz });
    setC4Error('');
    setC4ResultBanner(null);
    setC4Dealing(true);

    const deck = create1DeckShoe();
    const pCards = [deck.pop(), deck.pop(), deck.pop(), deck.pop(), deck.pop()];
    const dCards = [deck.pop(), deck.pop(), deck.pop(), deck.pop(), deck.pop()].map((c) => ({ ...c, hidden: true }));

    setC4DealerCards([]);
    dealOneByOne(pCards, setC4PlayerCards, () => {
      dealOneByOne(dCards, setC4DealerCards, () => {
        setC4Dealing(false);
        setC4Stage('decision');
      });
    });
  };

  const handleC4PlayInputChange = (text) => {
    setC4InputTexts((prev) => ({ ...prev, play: text }));
  };

  const handleC4PlayInputBlur = () => {
    const ante = c4Bets.ante || 0;
    const best = c4PlayerCards.length === 5 ? best4CardHand(c4PlayerCards) : null;
    const maxMult = getCrazy4MaxPlayMultiplier(best, { isUnfair, isRigged });
    const raw = parseBetInput(c4InputTexts.play) || ante;
    const next = adjustBetToConstraints(raw, {
      minBet: ante,
      maxBet: ante * maxMult,
      step: currentC4Tier.chips[0],
      maxBankroll: ante * maxMult,
    });
    setC4InputTexts((prev) => ({ ...prev, play: next > 0 ? money(next) : '0' }));
  };

  const handleC4Play = (mult) => {
    if (c4Dealing || c4Stage !== 'decision') return;
    const ante = c4Bets.ante || 0;
    const best = c4PlayerCards.length === 5 ? best4CardHand(c4PlayerCards) : null;
    const maxMult = getCrazy4MaxPlayMultiplier(best, { isUnfair, isRigged });
    let play = mult == null
      ? (parseBetInput(c4InputTexts.play) || ante)
      : ante * mult;
    play = Math.round(play);
    if (play < ante) {
      setC4Error(`Minimum Play wager is ${money(ante)} (1x).`);
      return;
    }
    if (play > ante * maxMult) {
      setC4Error(`Play is capped at ${maxMult}x (${money(ante * maxMult)}) for this hand.`);
      return;
    }
    if (ante + (c4Bets.superBonus || 0) + (c4Bets.queensUp || 0) + (c4Bets.diamondz || 0) + play > bankroll) {
      setC4Error(`Insufficient bankroll for a Play wager of ${money(play)}`);
      return;
    }
    const updated = { ...c4Bets, play };
    setC4Bets(updated);
    setC4Error('');
    setC4Dealing(true);
    setTimeout(() => resolveC4SoloShowdown(c4PlayerCards, c4DealerCards, updated, false), 420);
  };

  const handleC4Fold = () => {
    if (c4Dealing || c4Stage !== 'decision') return;
    const updated = { ...c4Bets, play: 0 };
    setC4Bets(updated);
    setC4Error('');
    setC4Dealing(true);
    setTimeout(() => resolveC4SoloShowdown(c4PlayerCards, c4DealerCards, updated, true), 420);
  };

  const handleNextC4Hand = () => {
    if (c4Dealing) return;
    setC4Stage('betting');
    setC4ResultBanner(null);
    setC4PlayerCards([]);
    setC4DealerCards([]);
    setC4Error('');
    const ante = Math.max(0, Math.round(c4LastBets.ante || 0));
    const queensUp = Math.max(0, Math.round(c4LastBets.queensUp || 0));
    const diamondz = Math.max(0, Math.round(c4LastBets.diamondz || 0));
    if (ante > 0 && ante * 2 + queensUp + diamondz <= bankroll) {
      setC4Bets({ ante, superBonus: ante, queensUp, diamondz, play: 0 });
      setC4InputTexts({
        ante: money(ante),
        superBonus: money(ante),
        queensUp: queensUp > 0 ? money(queensUp) : '0',
        diamondz: diamondz > 0 ? money(diamondz) : '0',
        play: '0',
      });
    } else {
      setC4Bets({ ante: 0, superBonus: 0, queensUp: 0, diamondz: 0, play: 0 });
      setC4InputTexts({ ante: '0', superBonus: '0', queensUp: '0', diamondz: '0', play: '0' });
    }
  };

  // ==========================================
  // HIGH CARD FLUSH HANDLERS
  // ==========================================
  const currentHcfTier = currentTcpTier;
  const [hcfSelectedChip, setHcfSelectedChip] = useState(/** @type {number | 'clear'} */ (currentHcfTier.chips[0]));
  const [hcfBets, setHcfBets] = useState({ ante: 0, flushBonus: 0, straightFlushBonus: 0, raise: 0 });
  const [hcfLastBets, setHcfLastBets] = useState({ ante: 0, flushBonus: 0, straightFlushBonus: 0 });
  const [hcfInputTexts, setHcfInputTexts] = useState({ ante: '0', flushBonus: '0', straightFlushBonus: '0', raise: '0' });
  const [hcfStage, setHcfStage] = useState(/** @type {'betting' | 'decision' | 'showdown'} */ ('betting'));
  const [hcfPlayerCards, setHcfPlayerCards] = useState(/** @type {any[]} */ ([]));
  const [hcfDealerCards, setHcfDealerCards] = useState(/** @type {any[]} */ ([]));
  const [hcfDealing, setHcfDealing] = useState(false);
  const [hcfResultBanner, setHcfResultBanner] = useState(/** @type {any} */ (null));
  const [hcfError, setHcfError] = useState('');

  // Flush Bonus is capped at 50% of the table maximum, Straight Flush Bonus at 25%.
  const hcfSideBetMax = (betType) => {
    if (betType === 'flushBonus') return sideBetCap(currentHcfTier, 50);
    if (betType === 'straightFlushBonus') return sideBetCap(currentHcfTier, 25);
    return currentHcfTier.maxBet;
  };

  const hcfMaxFor = (betType) => {
    const ante = hcfBets.ante || 0;
    if (betType === 'ante') return Math.max(0, Math.min(currentHcfTier.maxBet, bankroll));
    return Math.max(0, Math.min(hcfSideBetMax(betType), bankroll - ante));
  };

  const setHcfBet = (betType, value) => {
    const next = Math.max(0, Math.round(value || 0));
    setHcfBets((prev) => ({ ...prev, [betType]: next }));
    setHcfInputTexts((prev) => ({ ...prev, [betType]: next > 0 ? money(next) : '0' }));
  };

  const handleHcfInputChange = (betType, text) => {
    if (hcfStage !== 'betting' || hcfDealing) return;
    setHcfInputTexts((prev) => ({ ...prev, [betType]: text }));
    const raw = parseBetInput(text) || 0;
    setHcfBets((prev) => ({ ...prev, [betType]: raw }));
  };

  const handleHcfInputBlur = (betType) => {
    const lowChip = currentHcfTier.chips[0];
    const raw = parseBetInput(hcfInputTexts[betType]) || 0;
    const cap = hcfMaxFor(betType);
    const next = raw > 0
      ? adjustBetToConstraints(raw, {
          minBet: betType === 'ante' ? currentHcfTier.minBet : lowChip,
          maxBet: cap,
          step: lowChip,
          maxBankroll: cap,
        })
      : 0;
    setHcfBet(betType, next);
  };

  const handleClearHcfBet = (betType) => {
    if (hcfDealing) return;
    setHcfBet(betType, 0);
    setHcfError('');
  };

  const handleClearAllHcfBets = () => {
    if (hcfDealing || hcfStage !== 'betting') return;
    setHcfBets({ ante: 0, flushBonus: 0, straightFlushBonus: 0, raise: 0 });
    setHcfInputTexts({ ante: '0', flushBonus: '0', straightFlushBonus: '0', raise: '0' });
    setHcfError('');
  };

  const handleRebetHcf = () => {
    if (hcfDealing || hcfStage !== 'betting') return;
    const ante = Math.max(0, Math.round(hcfLastBets.ante || 0));
    const flushBonus = Math.max(0, Math.round(hcfLastBets.flushBonus || 0));
    const straightFlushBonus = Math.max(0, Math.round(hcfLastBets.straightFlushBonus || 0));
    if (ante <= 0 || ante + flushBonus + straightFlushBonus > bankroll) {
      setHcfError('Not enough bankroll to repeat the last bet.');
      return;
    }
    setHcfBets({ ante, flushBonus, straightFlushBonus, raise: 0 });
    setHcfInputTexts({
      ante: money(ante),
      flushBonus: flushBonus > 0 ? money(flushBonus) : '0',
      straightFlushBonus: straightFlushBonus > 0 ? money(straightFlushBonus) : '0',
      raise: '0',
    });
    setHcfError('');
  };

  const resolveHcfShowdown = (pCards, dCards, bets, isFold) => {
    const settle = () => {
    const res = evaluateHighCardFlush({
      playerCards: pCards,
      dealerCards: dCards,
      ante: bets.ante,
      flushBonus: bets.flushBonus,
      straightFlushBonus: bets.straightFlushBonus,
      raise: bets.raise,
      isFold,
      isAdvantage,
      isUnfair,
      isRigged,
      format: money,
    });
    const newBal = Math.max(0, bankroll + res.netProfit);
    updateSessionStats(res.netProfit, newBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta: res.mainNet,
      sideNetDelta: res.sideNet,
      gameKey: 'highcardflush',
    });
    setHcfResultBanner({
      text: `${res.summaryText} · ${res.pHand.name} vs ${res.dHand.name}`,
      netProfit: res.netProfit,
      qualifyNote: res.qualifyNote,
      notes: res.notes,
    });
    setHcfStage('showdown');
    setHcfDealing(false);
    };

    // Flip the dealer's cards one at a time, then settle the hand.
    dealOneByOne(dCards.map((c) => ({ ...c, hidden: false })), setHcfDealerCards, settle);
  };

  const handleDealHcf = () => {
    if (hcfDealing || hcfStage !== 'betting') return;
    const lowChip = currentHcfTier.chips[0];
    const rawAnte = parseBetInput(hcfInputTexts.ante) || hcfBets.ante || 0;
    const ante = rawAnte > 0
      ? adjustBetToConstraints(rawAnte, {
          minBet: currentHcfTier.minBet,
          maxBet: currentHcfTier.maxBet,
          step: lowChip,
          maxBankroll: bankroll,
        })
      : 0;
    if (ante <= 0) {
      setHcfError(`Place an Ante of at least ${money(currentHcfTier.minBet)} to deal.`);
      return;
    }
    const flushRaw = parseBetInput(hcfInputTexts.flushBonus) || hcfBets.flushBonus || 0;
    const sfRaw = parseBetInput(hcfInputTexts.straightFlushBonus) || hcfBets.straightFlushBonus || 0;
    const flushBonus = flushRaw > 0
      ? adjustBetToConstraints(flushRaw, {
          minBet: lowChip,
          maxBet: Math.min(hcfSideBetMax('flushBonus'), bankroll - ante),
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - ante),
        })
      : 0;
    const straightFlushBonus = sfRaw > 0
      ? adjustBetToConstraints(sfRaw, {
          minBet: lowChip,
          maxBet: Math.min(hcfSideBetMax('straightFlushBonus'), bankroll - ante - flushBonus),
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - ante - flushBonus),
        })
      : 0;
    if (ante + flushBonus + straightFlushBonus > bankroll) {
      setHcfError('Bankroll must cover the Ante and both side bets.');
      return;
    }

    setHcfBets({ ante, flushBonus, straightFlushBonus, raise: 0 });
    setHcfInputTexts({
      ante: money(ante),
      flushBonus: flushBonus > 0 ? money(flushBonus) : '0',
      straightFlushBonus: straightFlushBonus > 0 ? money(straightFlushBonus) : '0',
      raise: '0',
    });
    setHcfLastBets({ ante, flushBonus, straightFlushBonus });
    setHcfError('');
    setHcfResultBanner(null);
    setHcfDealing(true);
    setHcfStage('decision');
    setHcfDealerCards([]);

    const deck = create1DeckShoe();
    const pCards = Array.from({ length: 7 }, () => deck.pop());
    const dCards = Array.from({ length: 7 }, () => ({ ...deck.pop(), hidden: true }));

    dealOneByOne(pCards, setHcfPlayerCards, () => {
      dealOneByOne(dCards, setHcfDealerCards, () => setHcfDealing(false));
    });
  };

  const handleHcfRaiseInputChange = (text) => {
    setHcfInputTexts((prev) => ({ ...prev, raise: text }));
  };

  const handleHcfRaiseInputBlur = () => {
    const ante = hcfBets.ante || 0;
    const hand = hcfPlayerCards.length === 7 ? evaluateFlushHand(hcfPlayerCards) : null;
    const maxMult = getHcfMaxRaise(hand, { isAdvantage, isUnfair, isRigged });
    const raw = parseBetInput(hcfInputTexts.raise) || ante;
    const next = adjustBetToConstraints(raw, {
      minBet: ante,
      maxBet: ante * maxMult,
      step: currentHcfTier.chips[0],
      maxBankroll: ante * maxMult,
    });
    setHcfBets((prev) => ({ ...prev, raise: next }));
    setHcfInputTexts((prev) => ({ ...prev, raise: money(next) }));
  };

  const handleHcfRaise = (mult) => {
    if (hcfDealing || hcfStage !== 'decision') return;
    const ante = hcfBets.ante || 0;
    const hand = hcfPlayerCards.length === 7 ? evaluateFlushHand(hcfPlayerCards) : null;
    const maxMult = getHcfMaxRaise(hand, { isAdvantage, isUnfair, isRigged });
    let raise = mult == null ? (parseBetInput(hcfInputTexts.raise) || ante) : ante * mult;
    raise = Math.round(raise);
    if (raise < ante) {
      setHcfError(`Minimum raise is ${money(ante)} (1x).`);
      return;
    }
    if (raise > ante * maxMult) {
      setHcfError(`Raise is capped at ${maxMult}x (${money(ante * maxMult)}) for this hand.`);
      return;
    }
    if (ante + (hcfBets.flushBonus || 0) + (hcfBets.straightFlushBonus || 0) + raise > bankroll) {
      setHcfError(`Insufficient bankroll for a raise of ${money(raise)}`);
      return;
    }
    const updated = { ...hcfBets, raise };
    setHcfBets(updated);
    setHcfError('');
    setHcfDealing(true);
    setTimeout(() => resolveHcfShowdown(hcfPlayerCards, hcfDealerCards, updated, false), 420);
  };

  const handleHcfFold = () => {
    if (hcfDealing || hcfStage !== 'decision') return;
    const updated = { ...hcfBets, raise: 0 };
    setHcfBets(updated);
    setHcfError('');
    setHcfDealing(true);
    setTimeout(() => resolveHcfShowdown(hcfPlayerCards, hcfDealerCards, updated, true), 420);
  };

  const handleNextHcfHand = () => {
    if (hcfDealing) return;
    setHcfStage('betting');
    setHcfResultBanner(null);
    setHcfPlayerCards([]);
    setHcfDealerCards([]);
    setHcfError('');
    const ante = Math.max(0, Math.round(hcfLastBets.ante || 0));
    const flushBonus = Math.max(0, Math.round(hcfLastBets.flushBonus || 0));
    const straightFlushBonus = Math.max(0, Math.round(hcfLastBets.straightFlushBonus || 0));
    if (ante > 0 && ante + flushBonus + straightFlushBonus <= bankroll) {
      setHcfBets({ ante, flushBonus, straightFlushBonus, raise: 0 });
      setHcfInputTexts({
        ante: money(ante),
        flushBonus: flushBonus > 0 ? money(flushBonus) : '0',
        straightFlushBonus: straightFlushBonus > 0 ? money(straightFlushBonus) : '0',
        raise: '0',
      });
    } else {
      setHcfBets({ ante: 0, flushBonus: 0, straightFlushBonus: 0, raise: 0 });
      setHcfInputTexts({ ante: '0', flushBonus: '0', straightFlushBonus: '0', raise: '0' });
    }
  };

  // ==========================================
  // CASINO WAR HANDLERS
  // ==========================================
  const [warSelectedChip, setWarSelectedChip] = useState(/** @type {number | 'clear'} */ (currentWarTier.chips[0]));
  const [warBets, setWarBets] = useState({ main: 0, tie: 0, war: 0 });
  const [warLastBets, setWarLastBets] = useState({ main: 0, tie: 0 });
  const [warInputTexts, setWarInputTexts] = useState({ main: '0', tie: '0' });
  const [warStage, setWarStage] = useState(/** @type {'betting' | 'tie' | 'showdown'} */ ('betting'));
  const [warPlayerCard, setWarPlayerCard] = useState(/** @type {any} */ (null));
  const [warDealerCard, setWarDealerCard] = useState(/** @type {any} */ (null));
  const [warWarPlayerCard, setWarWarPlayerCard] = useState(/** @type {any} */ (null));
  const [warWarDealerCard, setWarWarDealerCard] = useState(/** @type {any} */ (null));
  const [warDealing, setWarDealing] = useState(false);
  const [warResultBanner, setWarResultBanner] = useState(/** @type {any} */ (null));
  const [warError, setWarError] = useState('');
  const [warCounters, setWarCounters] = useState({ playerWins: 0, dealerWins: 0, wars: 0, surrenders: 0, playerWarWins: 0, dealerWarWins: 0 });

  // A single shoe persists across hands; when the cut card is reached it is reshuffled.
  const warShoeRef = useRef(/** @type {any[]} */ ([]));
  const warCutRef = useRef(0);
  const warShoeDecksRef = useRef(0);

  const drawWarShoeCard = () => {
    const deckCount = isUnfair || isRigged ? 8 : 6;
    if (warShoeDecksRef.current !== deckCount || warShoeRef.current.length <= warCutRef.current) {
      warShoeRef.current = deckCount === 8 ? create8DeckShoe() : create6DeckShoe();
      warShoeDecksRef.current = deckCount;
      const min = deckCount === 8 ? 52 : 26;
      const max = deckCount === 8 ? 78 : 52;
      warCutRef.current = min + Math.floor(Math.random() * (max - min + 1));
    }
    return warShoeRef.current.pop();
  };

  const warMaxFor = (betType) => {
    const reserved = betType === 'tie' ? warBets.main || 0 : warBets.tie || 0;
    return Math.max(0, Math.min(currentWarTier.maxBet, bankroll - reserved));
  };

  const setWarBet = (betType, value) => {
    const next = Math.max(0, Math.round(value || 0));
    setWarBets((prev) => ({ ...prev, [betType]: next }));
    setWarInputTexts((prev) => ({ ...prev, [betType]: next > 0 ? money(next) : '0' }));
  };

  const handleWarInputChange = (betType, text) => {
    if (warStage !== 'betting' || warDealing) return;
    setWarInputTexts((prev) => ({ ...prev, [betType]: text }));
    setWarBets((prev) => ({ ...prev, [betType]: parseBetInput(text) || 0 }));
  };

  const handleWarInputBlur = (betType) => {
    const lowChip = currentWarTier.chips[0];
    const raw = parseBetInput(warInputTexts[betType]) || 0;
    const cap = warMaxFor(betType);
    const next = raw > 0
      ? adjustBetToConstraints(raw, {
          minBet: betType === 'main' ? currentWarTier.minBet : lowChip,
          maxBet: cap,
          step: lowChip,
          maxBankroll: cap,
        })
      : 0;
    setWarBet(betType, next);
  };

  const handleClearWarBet = (betType) => {
    if (warDealing) return;
    setWarBet(betType, 0);
    setWarError('');
  };

  const handleClearAllWarBets = () => {
    if (warDealing || warStage !== 'betting') return;
    setWarBets({ main: 0, tie: 0, war: 0 });
    setWarInputTexts({ main: '0', tie: '0' });
    setWarError('');
  };

  const handleRebetWar = () => {
    if (warDealing || warStage !== 'betting') return;
    const main = Math.max(0, Math.round(warLastBets.main || 0));
    const tie = Math.max(0, Math.round(warLastBets.tie || 0));
    if (main <= 0 || main + tie > bankroll) {
      setWarError('Not enough bankroll to repeat the last bet.');
      return;
    }
    setWarBets({ main, tie, war: 0 });
    setWarInputTexts({ main: money(main), tie: tie > 0 ? money(tie) : '0' });
    setWarError('');
  };

  const settleWarRound = ({ playerCard, dealerCard, warPlayer = null, warDealer = null, bets, surrendered = false }) => {
    const res = evaluateCasinoWar({
      playerCard,
      dealerCard,
      warPlayerCard: warPlayer,
      warDealerCard: warDealer,
      mainBet: bets.main || 0,
      tieBet: bets.tie || 0,
      warBet: bets.war || 0,
      surrendered,
      chip: currentWarTier.chips[0],
      isAdvantage,
      isUnfair,
      isRigged,
      format: money,
    });
    const newBal = Math.max(0, bankroll + res.netProfit);
    recordChallenge(recordCasinoWarHand, {
      rank: playerCard?.rank ?? null,
      won: (res.mainNet || 0) > 0,
    });
    updateSessionStats(res.netProfit, newBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta: res.mainNet,
      sideNetDelta: res.sideNet,
      gameKey: 'casinowar',
    });
    setWarResultBanner({
      text: res.summaryText,
      netProfit: res.netProfit,
      notes: res.notes,
    });
    setWarCounters((prev) => {
      const next = { ...prev };
      if (res.summaryText === 'PLAYER WINS') next.playerWins += 1;
      else if (res.summaryText === 'DEALER WINS') next.dealerWins += 1;
      else if (res.summaryText === 'SURRENDERED') next.surrenders += 1;
      if (res.wentToWar) {
        next.wars += 1;
        if (res.warOutcome === 'win') next.playerWarWins += 1;
        else if (res.warOutcome === 'loss') next.dealerWarWins += 1;
      }
      return next;
    });
    setWarStage('showdown');
    setWarDealing(false);
  };

  const handleDealWar = () => {
    if (warDealing || warStage !== 'betting') return;
    const lowChip = currentWarTier.chips[0];
    const rawMain = parseBetInput(warInputTexts.main) || warBets.main || 0;
    const main = rawMain > 0
      ? adjustBetToConstraints(rawMain, {
          minBet: currentWarTier.minBet,
          maxBet: currentWarTier.maxBet,
          step: lowChip,
          maxBankroll: bankroll,
        })
      : 0;
    if (main <= 0) {
      setWarError(`Place a Main Bet of at least ${money(currentWarTier.minBet)} to deal.`);
      return;
    }
    const rawTie = parseBetInput(warInputTexts.tie) || warBets.tie || 0;
    const tie = rawTie > 0
      ? adjustBetToConstraints(rawTie, {
          minBet: lowChip,
          maxBet: Math.min(currentWarTier.maxBet, bankroll - main),
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - main),
        })
      : 0;
    if (main + tie > bankroll) {
      setWarError('Bankroll must cover both the Main Bet and the Tie Bet.');
      return;
    }

    setWarBets({ main, tie, war: 0 });
    setWarInputTexts({ main: money(main), tie: tie > 0 ? money(tie) : '0' });
    setWarLastBets({ main, tie });
    setWarError('');
    setWarResultBanner(null);
    setWarWarPlayerCard(null);
    setWarWarDealerCard(null);
    setWarPlayerCard(null);
    setWarDealerCard(null);
    setWarDealing(true);

    const pCard = drawWarShoeCard();
    const dCard = drawWarShoeCard();

    setTimeout(() => {
      setWarPlayerCard({ ...pCard, hidden: false });
      setWarDealerCard({ ...dCard, hidden: false });
      setWarDealing(false);
      const pVal = warRankValue(pCard);
      const dVal = warRankValue(dCard);
      if (pVal === dVal) {
        setWarStage('tie');
      } else {
        settleWarRound({ playerCard: pCard, dealerCard: dCard, bets: { main, tie, war: 0 } });
      }
    }, 500);
  };

  const handleWarSurrender = () => {
    if (warDealing || warStage !== 'tie') return;
    if (isUnfair) {
      setWarError('Surrender is not offered on these tables.');
      return;
    }
    setWarDealing(true);
    setTimeout(() => {
      settleWarRound({
        playerCard: warPlayerCard,
        dealerCard: warDealerCard,
        bets: { ...warBets, war: 0 },
        surrendered: true,
      });
    }, 350);
  };

  const handleWarGoToWar = () => {
    if (warDealing || warStage !== 'tie') return;
    const main = warBets.main || 0;
    const tie = warBets.tie || 0;
    if (main <= 0) return;
    if (main * 2 + tie > bankroll) {
      setWarError(`A war costs another ${money(main)}; not enough bankroll.`);
      return;
    }
    setWarError('');
    setWarDealing(true);
    // Burn three cards, then one fresh card to each side.
    drawWarShoeCard();
    drawWarShoeCard();
    drawWarShoeCard();
    const pWar = drawWarShoeCard();
    const dWar = drawWarShoeCard();
    setTimeout(() => {
      setWarWarPlayerCard({ ...pWar, hidden: false });
      setWarWarDealerCard({ ...dWar, hidden: false });
      settleWarRound({
        playerCard: warPlayerCard,
        dealerCard: warDealerCard,
        warPlayer: pWar,
        warDealer: dWar,
        bets: { ...warBets, war: main },
      });
    }, 650);
  };

  const handleNextWarHand = () => {
    if (warDealing) return;
    setWarStage('betting');
    setWarResultBanner(null);
    setWarPlayerCard(null);
    setWarDealerCard(null);
    setWarWarPlayerCard(null);
    setWarWarDealerCard(null);
    setWarError('');
    const main = Math.max(0, Math.round(warLastBets.main || 0));
    const tie = Math.max(0, Math.round(warLastBets.tie || 0));
    if (main > 0 && main + tie <= bankroll) {
      setWarBets({ main, tie, war: 0 });
      setWarInputTexts({ main: money(main), tie: tie > 0 ? money(tie) : '0' });
    } else {
      setWarBets({ main: 0, tie: 0, war: 0 });
      setWarInputTexts({ main: '0', tie: '0' });
    }
  };



  // ==========================================
  // VIDEO POKER (JACKS OR BETTER) HANDLERS
  // ==========================================
  const handleSelectVpCoins = (coinCount) => {
    if (vpDealing || vpStage === 'hold') return;
    const c = Math.min(5, Math.max(1, Math.round(coinCount)));
    if (c * currentVpTier.coinValue > bankroll) {
      setVpError(`Insufficient bankroll for ${c} coin${c > 1 ? 's' : ''} (${money((c * currentVpTier.coinValue))})`);
      return;
    }
    setVpCoins(c);
    setVpError('');
  };

  const handleToggleVpHold = (idx) => {
    if (vpDealing || vpStage !== 'hold') return;
    setVpHeld((prev) => prev.map((val, i) => (i === idx ? !val : val)));
  };

  const handleClearVpHolds = () => {
    if (vpDealing || vpStage !== 'hold') return;
    setVpHeld([false, false, false, false, false]);
  };

  const handleDealVp = () => {
    if (vpDealing || vpStage === 'hold') return;
    const activeCoins = Math.min(5, Math.max(1, Math.round(vpCoins)));
    const wager = activeCoins * currentVpTier.coinValue;
    if (wager <= 0 || wager > bankroll) {
      setVpError(`Insufficient bankroll for ${activeCoins} coin${activeCoins > 1 ? 's' : ''} (${money(wager)})`);
      return;
    }

    clearVpTimeouts();
    setVpError('');
    setVpResultBanner(null);
    setVpHeld([false, false, false, false, false]);
    setVpDealing(true);
    vpStartBankrollRef.current = bankroll;

    if (isMultiplayer && mpCurrentBetIndex === 0 && vpStage === 'betting') {
      vpMpResultsRef.current = [];
    }

    // Standard 52-card deck (53 cards w/ Joker in Advantage Mode): remove dealt cards so discards cannot reappear
    const fullDeck = create1DeckShoe(isAdvantage);
    const dealt = fullDeck.slice(0, 5);
    const dealtKeys = new Set(dealt.map((c) => `${c.rank}-${c.suit}`));
    const remaining = fullDeck.slice(5).filter((c) => !dealtKeys.has(`${c.rank}-${c.suit}`));
    vpDealtKeysRef.current = dealtKeys;
    vpDeckRef.current = remaining;

    setVpHand([]);
    dealt.forEach((_, idx) => {
      scheduleVp(() => {
        setVpHand(dealt.slice(0, idx + 1));
        if (idx === 4) {
          setVpDealing(false);
          setVpStage('hold');
        }
      }, 95 * (idx + 1));
    });
  };

  const finishVpMpRound = (resultsList) => {
    const tableMainNet = Math.round(resultsList.reduce((s, r) => s + r.netProfit, 0));
    setSessions((prev) => {
      const updated = prev.map((s) => {
        if (s.id === activeSessionId && s.mode === 'friends') {
          let dealerNetHouseChange = 0;
          const updatedPlayers = (s.players || []).map((p) => {
            const res = resultsList.find((r) => r.playerId === p.id);
            if (res) {
              const newBal = Math.max(0, Math.round(p.bankroll + res.netProfit));
              dealerNetHouseChange -= res.netProfit;
              const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
              return {
                ...p,
                bankroll: newBal,
                roundsPlayed: (p.roundsPlayed || 0) + 1,
                biggestWin: Math.max(p.biggestWin || 0, res.netProfit > 0 ? res.netProfit : 0),
                biggestLoss: Math.max(p.biggestLoss || 0, res.netProfit < 0 ? Math.abs(res.netProfit) : 0),
                peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                gameStats: addGameStatDelta(p.gameStats, 'videopoker', res.netProfit, 0, 1),
                chipHistory: [...pHist, newBal].slice(-200),
                status: newBal <= 0 ? 'completed' : p.status || 'active',
              };
            }
            return p;
          });

          let finalPlayers = updatedPlayers;
          if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
            finalPlayers = updatedPlayers.map((p) => {
              if (p.name === s.assignedDealer) {
                const newBal = Math.max(0, Math.round(p.bankroll + dealerNetHouseChange));
                const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                return {
                  ...p,
                  bankroll: newBal,
                  roundsPlayed: (p.roundsPlayed || 0) + 1,
                  biggestWin: Math.max(p.biggestWin || 0, dealerNetHouseChange > 0 ? dealerNetHouseChange : 0),
                  biggestLoss: Math.max(p.biggestLoss || 0, dealerNetHouseChange < 0 ? Math.abs(dealerNetHouseChange) : 0),
                  peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                  gameStats: addGameStatDelta(p.gameStats, 'videopoker', -tableMainNet, 0, 1),
                  chipHistory: [...dHist, newBal].slice(-200),
                };
              }
              return p;
            });
          }

          const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
          const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

          return {
            ...s,
            players: finalPlayers,
            roundsPlayed: (s.roundsPlayed || 0) + 1,
            gameStats: addGameStatDelta(s.gameStats, 'videopoker', tableMainNet, 0, 1),
            chipHistory: [...sessHist, totalGroupChips].slice(-400),
            lastPlayed: Date.now(),
          };
        }
        return s;
      });
      persistCasinoSessions(updated, activeSessionId);
      return updated;
    });

    setMpRoundResults(resultsList);
    setMpStage('results');
  };

  const handleDrawVp = () => {
    if (vpDealing || vpStage !== 'hold' || vpHand.length !== 5) return;
    clearVpTimeouts();
    setVpDealing(true);
    setVpError('');

    // Strictly draw from the remaining 47 cards, excluding all 5 originally dealt cards
    const dealtKeys = vpDealtKeysRef.current || new Set();
    const safePool = (vpDeckRef.current || []).filter((c) => !dealtKeys.has(`${c.rank}-${c.suit}`));
    let drawCursor = 0;
    const replacedIndices = [];
    const finalHand = vpHand.map((card, idx) => {
      if (vpHeld[idx]) return card;
      replacedIndices.push(idx);
      const nextCard = safePool[drawCursor];
      drawCursor += 1;
      return nextCard || card;
    });
    vpDeckRef.current = safePool.slice(drawCursor);

    const activeCoins = Math.min(5, Math.max(1, Math.round(vpCoins)));
    const wager = activeCoins * currentVpTier.coinValue;
    const handEval = evaluateVideoPokerHand(finalHand, isUnfair, isRigged);
    const payoutCoins = getVpPayoutCoins(handEval.key, activeCoins, isUnfair, isRigged);
    const totalReturn = Math.round(payoutCoins * currentVpTier.coinValue);
    const netProfit = Math.round(totalReturn - wager);

    const applySettlement = () => {
      setVpHand(finalHand);
      setVpDealing(false);
      setVpStage('settled');
      setVpResultBanner({
        handKey: handEval.key,
        handName: handEval.name,
        payoutCoins,
        totalReturn,
        wager,
        netProfit,
        winningCardIds: handEval.winningCardIds || [],
        type: netProfit > 0 ? 'win' : netProfit === 0 && payoutCoins > 0 ? 'push' : 'loss',
      });

      // CHALLENGES: which rank made four of a kind (the joker takes the majority rank)
      {
        let quadRank = null;
        if (handEval.key === 'fourKind') {
          const counts = {};
          finalHand.forEach((c) => {
            if (!c || c.isJoker || c.rank === 'JOKER') return;
            counts[c.rank] = (counts[c.rank] || 0) + 1;
          });
          const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
          if (best) quadRank = best[0];
        }
        recordChallenge(recordVideoPokerHand, { quadRank });
      }

      if (isMultiplayer && currentMpBettor) {
        const entry = {
          playerId: currentMpBettor.id,
          playerName: currentMpBettor.name,
          totalBet: wager,
          totalPayout: totalReturn,
          mainPlaced: wager,
          mainReturns: totalReturn,
          mainNet: netProfit,
          sidePlaced: 0,
          sideReturns: 0,
          sideNet: 0,
          netProfit,
          summaryText: payoutCoins > 0 ? handEval.name : 'No Win',
        };
        const nextResults = [...vpMpResultsRef.current.filter((r) => r.playerId !== currentMpBettor.id), entry];
        vpMpResultsRef.current = nextResults;
      } else {
        const startBal = vpStartBankrollRef.current ?? bankroll;
        const newBal = Math.max(0, Math.round(startBal + netProfit));
        updateSessionStats(netProfit, newBal, {
          checkBust: true,
          incrementRound: true,
          mainNetDelta: netProfit,
          sideNetDelta: 0,
          gameKey: 'videopoker',
        });
      }
    };

    if (replacedIndices.length === 0) {
      applySettlement();
      return;
    }

    // Flip unheld slots face down, then deal replacement cards one at a time
    setVpHand(vpHand.map((c, idx) => (vpHeld[idx] ? c : { ...c, hidden: true })));
    const stepMs = 140;
    replacedIndices.forEach((slotIdx, stepOrder) => {
      scheduleVp(() => {
        setVpHand((prev) =>
          prev.map((c, idx) => (idx === slotIdx ? finalHand[slotIdx] : c))
        );
        if (stepOrder === replacedIndices.length - 1) {
          scheduleVp(applySettlement, 150);
        }
      }, 150 + stepOrder * stepMs);
    });
  };

  const handleAdvanceVpMp = () => {
    if (!isMultiplayer || vpDealing || vpStage !== 'settled') return;
    if (mpCurrentBetIndex + 1 < activeBettors.length) {
      const nextIdx = mpCurrentBetIndex + 1;
      const nextPlayer = activeBettors[nextIdx];
      const nextBal = nextPlayer?.bankroll || 0;
      const maxAffordableCoins = Math.min(5, Math.max(1, Math.floor(nextBal / currentVpTier.coinValue)));
      setMpCurrentBetIndex(nextIdx);
      setVpCoins((prev) => Math.min(prev, maxAffordableCoins));
      setVpStage('betting');
      setVpHand([]);
      setVpHeld([false, false, false, false, false]);
      setVpResultBanner(null);
      setVpError('');
      return;
    }
    finishVpMpRound(vpMpResultsRef.current);
  };

  // ==========================================
  // FACE UP PAI GOW POKER HANDLERS
  // ==========================================
  // Ace-High is capped at 50% of the table maximum, the Fortune Bonus at 25%.
  const pgBetMax = (betType) => {
    if (betType === 'aceHigh') return sideBetCap(currentPgTier, 50);
    if (betType === 'fortune') return sideBetCap(currentPgTier, 25);
    return currentPgTier.maxBet;
  };

  const handleAddPgChip = (betType, chipVal) => {
    if (pgStage !== 'betting' || pgDealing) return;
    if (pgSelectedChip === 'clear' || chipVal === 'clear') {
      handleClearPgBet(betType);
      return;
    }
    const lowChip = currentPgTier.chips[0];
    const maxBet = pgBetMax(betType);
    const otherTotal =
      (betType !== 'main' ? pgBets.main || 0 : 0) +
      (betType !== 'aceHigh' ? pgBets.aceHigh || 0 : 0) +
      (betType !== 'fortune' ? pgBets.fortune || 0 : 0);
    const maxBankrollForBet = Math.max(0, bankroll - otherTotal);
    const minForBet = betType === 'main' ? currentPgTier.minBet : lowChip;
    const current = pgBets[betType] || 0;
    const rawTarget =
      chipVal === 'max' || pgSelectedChip === 'max'
        ? Math.min(maxBet, maxBankrollForBet)
        : current + (Number(chipVal) || 0);
    const next = adjustBetToConstraints(rawTarget, {
      minBet: minForBet,
      maxBet,
      step: lowChip,
      maxBankroll: maxBankrollForBet,
    });
    if (next <= 0) return;
    setPgBets((prev) => ({ ...prev, [betType]: next }));
    setPgInputTexts((prev) => ({ ...prev, [betType]: money(next) }));
    setPgError('');
  };

  const handlePgInputChange = (betType, text) => {
    if (pgStage !== 'betting' || pgDealing) return;
    const rawVal = parseBetInput(text);
    const otherTotal =
      (betType !== 'main' ? pgBets.main || 0 : 0) +
      (betType !== 'aceHigh' ? pgBets.aceHigh || 0 : 0) +
      (betType !== 'fortune' ? pgBets.fortune || 0 : 0);
    const maxAllowed = Math.min(pgBetMax(betType), Math.max(0, bankroll - otherTotal));
    const val = Math.min(Math.max(0, rawVal), Math.max(0, maxAllowed));
    setPgBets((prev) => ({ ...prev, [betType]: val }));
    setPgInputTexts((prev) => ({ ...prev, [betType]: text }));
    setPgError('');
  };

  const handlePgInputBlur = (betType) => {
    if (pgStage !== 'betting' || pgDealing) return;
    const lowChip = currentPgTier.chips[0];
    const rawVal = parseBetInput(pgInputTexts[betType]);
    if (rawVal <= 0) {
      setPgBets((prev) => ({ ...prev, [betType]: 0 }));
      setPgInputTexts((prev) => ({ ...prev, [betType]: '0' }));
      return;
    }
    const otherTotal =
      (betType !== 'main' ? pgBets.main || 0 : 0) +
      (betType !== 'aceHigh' ? pgBets.aceHigh || 0 : 0) +
      (betType !== 'fortune' ? pgBets.fortune || 0 : 0);
    const maxBankrollForBet = Math.max(0, bankroll - otherTotal);
    const adj = adjustBetToConstraints(rawVal, {
      minBet: betType === 'main' ? currentPgTier.minBet : lowChip,
      maxBet: pgBetMax(betType),
      step: lowChip,
      maxBankroll: maxBankrollForBet,
    });
    setPgBets((prev) => ({ ...prev, [betType]: adj }));
    setPgInputTexts((prev) => ({ ...prev, [betType]: money(adj) }));
  };

  const handleClearPgBet = (betType) => {
    if (pgStage !== 'betting' || pgDealing) return;
    setPgBets((prev) => ({ ...prev, [betType]: 0 }));
    setPgInputTexts((prev) => ({ ...prev, [betType]: '0' }));
    setPgError('');
  };

  const handleClearAllPgBets = () => {
    if (pgStage !== 'betting' || pgDealing) return;
    setPgBets({ main: 0, aceHigh: 0, fortune: 0 });
    setPgInputTexts({ main: '0', aceHigh: '0', fortune: '0' });
    setPgError('');
  };

  const handleRebetPg = () => {
    if (pgStage !== 'betting' || pgDealing) return;
    const prevPlayerBets = isMultiplayer && currentMpBettor
      ? (pgLastBetsByPlayer[currentMpBettor.id] || pgLastBets)
      : pgLastBets;
    const main = Math.max(0, Math.round(prevPlayerBets?.main || 0));
    const aceHigh = Math.max(0, Math.round(prevPlayerBets?.aceHigh || 0));
    const fortune = Math.max(0, Math.round(prevPlayerBets?.fortune || 0));
    const needed = main + aceHigh + fortune;
    if (needed <= 0) return;
    if (needed > bankroll) {
      setPgError('Insufficient bankroll for Same Bet');
      return;
    }
    setPgBets({ main, aceHigh, fortune });
    setPgInputTexts({ main: money(main), aceHigh: money(aceHigh), fortune: money(fortune) });
    setPgError('');
  };

  const evaluatePgHandOutcome = ({ pCards, pHighCards, pLowCards, dCards, dHighCards, dLowCards, bets, isAutoPush, autoPushLabel = 'Ace-High' }) => {
    const mainWager = bets.main || 0;
    const aceHighWager = bets.aceHigh || 0;
    const fortuneWager = bets.fortune || 0;
    const notes = [];

    let mainReturns = 0;
    let summaryText = '';

    if (isAutoPush) {
      mainReturns = mainWager;
      summaryText = 'AUTO PUSH';
      notes.push(`Dealer ${autoPushLabel}: Main Bet Returned`);
    } else {
      const validSplit = isValidPaiGowSplit(pHighCards, pLowCards);
      if (!validSplit) {
        mainReturns = 0;
        summaryText = 'FOUL (LOSS)';
        notes.push(`Foul (Lo > Hi): Main -${money(mainWager)}`);
      } else {
        const pHiEval = evaluatePaiGow5CardHand(pHighCards);
        const pLoEval = evaluatePaiGow2CardHand(pLowCards);
        const dHiEval = evaluatePaiGow5CardHand(dHighCards);
        const dLoEval = evaluatePaiGow2CardHand(dLowCards);

        // Exact ties ("Copy") go to the dealer, unless advantage mode gives them to the player
        const pHiWin = pHiEval.score > dHiEval.score || (isAdvantage && pHiEval.score === dHiEval.score);
        const pLoWin = pLoEval.score > dLoEval.score || (isAdvantage && pLoEval.score === dLoEval.score);

        if (pHiWin && pLoWin) {
          mainReturns = mainWager * 2;
          summaryText = 'WIN (2/2)';
          notes.push(`Main (1:1): +${money(mainWager)}`);
        } else if (pHiWin || pLoWin) {
          mainReturns = mainWager;
          summaryText = 'PUSH (1/2)';
          notes.push(`Main: Push (${pHiWin ? 'Won Hi' : 'Won Lo'})`);
        } else {
          mainReturns = 0;
          summaryText = 'LOSS (0/2)';
          notes.push(`Main: -${money(mainWager)}`);
        }
      }
    }

    let sideReturns = 0;
    if (aceHighWager > 0) {
      const ahRes = evaluatePaiGowAceHighSideBet(dCards, pCards, isUnfair, isRigged);
      if (ahRes.win) {
        const winAmt = Math.round(aceHighWager * ahRes.mult);
        sideReturns += aceHighWager + winAmt;
        notes.push(`Ace-High (${ahRes.name}): +${money(winAmt)}`);
      } else {
        notes.push(`Ace-High: -${money(aceHighWager)}`);
      }
    }

    if (fortuneWager > 0) {
      const fbRes = evaluatePaiGow7CardFortuneBonus(pCards, isUnfair, isRigged);
      if (fbRes.win) {
        const winAmt = Math.round(fortuneWager * fbRes.mult);
        sideReturns += fortuneWager + winAmt;
        notes.push(`Fortune (${fbRes.name}): +${money(winAmt)}`);
      } else {
        notes.push(`Fortune: -${money(fortuneWager)}`);
      }
    }

    const sideInvested = aceHighWager + fortuneWager;
    const totalInvested = mainWager + sideInvested;
    const returns = Math.round(mainReturns + sideReturns);
    const mainNet = Math.round(mainReturns - mainWager);
    const sideNet = Math.round(sideReturns - sideInvested);
    const netProfit = Math.round(returns - totalInvested);

    return {
      returns,
      totalInvested,
      mainNet,
      sideNet,
      netProfit,
      notes,
      summaryText,
    };
  };

  // Face-up Pai Gow: if no legal setting of the player's seven cards can win
  // either hand, the round is a guaranteed loss, so it settles without asking.
  const pgNoWinningSetting = (pCards, dHighCards, dLowCards) => {
    if (!pCards || pCards.length !== 7) return false;
    const dHiScore = evaluatePaiGow5CardHand(dHighCards).score;
    const dLoScore = evaluatePaiGow2CardHand(dLowCards).score;
    return getAllPaiGowSplits(pCards).every(({ highCards, lowCards }) => {
      if (!isValidPaiGowSplit(highCards, lowCards)) return true; // Foul counts as a loss.
      const hi = evaluatePaiGow5CardHand(highCards).score;
      const lo = evaluatePaiGow2CardHand(lowCards).score;
      const hiWin = isAdvantage ? hi >= dHiScore : hi > dHiScore;
      const loWin = isAdvantage ? lo >= dLoScore : lo > dLoScore;
      return !hiWin && !loWin;
    });
  };

  const finishPgMpRound = (finalPlayersMap) => {
    const dCards = pgDealerCardsRef.current;
    const dHouseWay = computePaiGowHouseWay(dCards, isUnfair, isRigged);
    const autoPushLabel = dHouseWay.autoPushRank === 12 ? 'Queen-High' : dHouseWay.autoPushRank === 13 ? 'King-High' : 'Ace-High';
    setPgDealerHigh(dHouseWay.highCards);
    setPgDealerLow(dHouseWay.lowCards);
    setPgDealerSplitShown(!dHouseWay.isAceHighAutoPush);

    const roundResultsList = activeBettors.map((p) => {
      const pData = finalPlayersMap[p.id];
      if (!pData) {
        return {
          playerId: p.id,
          playerName: p.name,
          totalBet: 0,
          totalPayout: 0,
          mainPlaced: 0,
          mainReturns: 0,
          mainNet: 0,
          sidePlaced: 0,
          sideReturns: 0,
          sideNet: 0,
          netProfit: 0,
          summaryText: '0',
        };
      }
      const ev = evaluatePgHandOutcome({
        pCards: pData.cards,
        pHighCards: pData.highCards,
        pLowCards: pData.lowCards,
        dCards,
        dHighCards: dHouseWay.highCards,
        dLowCards: dHouseWay.lowCards,
        bets: pData.bets,
        isAutoPush: dHouseWay.isAceHighAutoPush,
        autoPushLabel,
      });
      const mainPlaced = pData.bets.main || 0;
      const sidePlaced = (pData.bets.aceHigh || 0) + (pData.bets.fortune || 0);
      return {
        playerId: p.id,
        playerName: p.name,
        totalBet: ev.totalInvested,
        totalPayout: ev.returns,
        mainPlaced,
        mainReturns: ev.mainNet + mainPlaced,
        mainNet: ev.mainNet,
        sidePlaced,
        sideReturns: ev.sideNet + sidePlaced,
        sideNet: ev.sideNet,
        netProfit: ev.netProfit,
        summaryText: ev.summaryText,
      };
    });

    const tableNet = Math.round(roundResultsList.reduce((s, r) => s + r.netProfit, 0));
    const tableMainNet = Math.round(roundResultsList.reduce((s, r) => s + (r.mainNet || 0), 0));
    const tableSideNet = Math.round(roundResultsList.reduce((s, r) => s + (r.sideNet || 0), 0));
    const playerBreakdownNotes = roundResultsList.map(
      (r) => `${r.playerName}: ${r.summaryText} (${r.netProfit >= 0 ? `+${money(r.netProfit)}` : `-${money(Math.abs(r.netProfit))}`})`
    );

    setSessions((prev) => {
      const updated = prev.map((s) => {
        if (s.id === activeSessionId && s.mode === 'friends') {
          let dealerNetHouseChange = 0;
          const updatedPlayers = (s.players || []).map((p) => {
            const res = roundResultsList.find((r) => r.playerId === p.id);
            if (res) {
              const newBal = Math.max(0, Math.round(p.bankroll + res.netProfit));
              dealerNetHouseChange -= res.netProfit;
              const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
              return {
                ...p,
                bankroll: newBal,
                roundsPlayed: (p.roundsPlayed || 0) + 1,
                biggestWin: Math.max(p.biggestWin || 0, res.netProfit > 0 ? res.netProfit : 0),
                biggestLoss: Math.max(p.biggestLoss || 0, res.netProfit < 0 ? Math.abs(res.netProfit) : 0),
                peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                gameStats: addGameStatDelta(p.gameStats, 'paigow', res.mainNet || 0, res.sideNet || 0, 1),
                chipHistory: [...pHist, newBal].slice(-200),
                status: newBal <= 0 ? 'completed' : p.status || 'active',
              };
            }
            return p;
          });

          let finalPlayers = updatedPlayers;
          if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
            finalPlayers = updatedPlayers.map((p) => {
              if (p.name === s.assignedDealer) {
                const newBal = Math.max(0, Math.round(p.bankroll + dealerNetHouseChange));
                const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                return {
                  ...p,
                  bankroll: newBal,
                  roundsPlayed: (p.roundsPlayed || 0) + 1,
                  biggestWin: Math.max(p.biggestWin || 0, dealerNetHouseChange > 0 ? dealerNetHouseChange : 0),
                  biggestLoss: Math.max(p.biggestLoss || 0, dealerNetHouseChange < 0 ? Math.abs(dealerNetHouseChange) : 0),
                  peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                  gameStats: addGameStatDelta(p.gameStats, 'paigow', -tableMainNet, -tableSideNet, 1),
                  chipHistory: [...dHist, newBal].slice(-200),
                };
              }
              return p;
            });
          }

          const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
          const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

          return {
            ...s,
            players: finalPlayers,
            roundsPlayed: (s.roundsPlayed || 0) + 1,
            gameStats: addGameStatDelta(s.gameStats, 'paigow', tableMainNet, tableSideNet, 1),
            chipHistory: [...sessHist, totalGroupChips].slice(-400),
            lastPlayed: Date.now(),
          };
        }
        return s;
      });
      persistCasinoSessions(updated, activeSessionId);
      return updated;
    });

    setPgResultBanner({
      type: tableNet > 0 ? 'win' : tableNet < 0 ? 'loss' : 'push',
      netProfit: tableNet,
      text: dHouseWay.isAceHighAutoPush ? `AUTO PUSH (Dealer ${autoPushLabel})` : 'Table Showdown',
      notes: playerBreakdownNotes,
    });
    setPgDealing(false);
    setPgStage('showdown');
    schedulePg(() => {
      setMpRoundResults(roundResultsList);
      setMpStage('results');
    }, 1000);
  };

  const handleDealPaiGow = () => {
    if (pgDealing || pgStage !== 'betting') return;
    const lowChip = currentPgTier.chips[0];
    const rawMain = parseBetInput(pgInputTexts.main) || pgBets.main || 0;
    const rawAceHigh = parseBetInput(pgInputTexts.aceHigh) || pgBets.aceHigh || 0;
    const rawFortune = parseBetInput(pgInputTexts.fortune) || pgBets.fortune || 0;

    const normMain = rawMain > 0
      ? adjustBetToConstraints(rawMain, {
          minBet: currentPgTier.minBet,
          maxBet: currentPgTier.maxBet,
          step: lowChip,
          maxBankroll: bankroll,
        })
      : 0;
    const normAceHigh = rawAceHigh > 0
      ? adjustBetToConstraints(rawAceHigh, {
          minBet: lowChip,
          maxBet: pgBetMax('aceHigh'),
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - normMain),
        })
      : 0;
    const normFortune = rawFortune > 0
      ? adjustBetToConstraints(rawFortune, {
          minBet: lowChip,
          maxBet: pgBetMax('fortune'),
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - normMain - normAceHigh),
        })
      : 0;

    const effectiveBets = { main: normMain, aceHigh: normAceHigh, fortune: normFortune };
    if (normMain !== pgBets.main || normAceHigh !== pgBets.aceHigh || normFortune !== pgBets.fortune) {
      setPgBets(effectiveBets);
      setPgInputTexts({ main: money(normMain), aceHigh: money(normAceHigh), fortune: money(normFortune) });
    }

    if (normMain <= 0) {
      setPgError(`Place at least ${money(currentPgTier.minBet)} on Main Bet to deal.`);
      return;
    }
    if (normMain + normAceHigh + normFortune > bankroll) {
      setPgError('Insufficient bankroll for total Pai Gow wagers.');
      return;
    }

    clearPgTimeouts();
    setPgDealing(true);
    setPgResultBanner(null);
    setPgError('');
    pgStartBankrollRef.current = bankroll;

    const draw7Cards = (deckArr, excludedIds = new Set()) => {
      if (deckArr.length < 7) {
        const fresh = createPaiGowDeck().filter((c) => !excludedIds.has(`${c.rank}-${c.suit}`));
        deckArr.splice(0, deckArr.length, ...fresh);
      }
      return deckArr.splice(0, 7);
    };

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      setPgLastBetsByPlayer((prev) => ({ ...prev, [pid]: { ...effectiveBets } }));
      const isFirst = Object.keys(pgMpPlayersRef.current).length === 0;
      if (isFirst) {
        pgDeckRef.current = createPaiGowDeck();
        pgDealerCardsRef.current = pgDeckRef.current.splice(0, 7);
        pgMpPlayersRef.current = {};
        setPgDealerSplitShown(false);
        setPgDealerAutoPush(false);
        setPgDealerHigh([]);
        setPgDealerLow([]);
      }
      const dCards = pgDealerCardsRef.current;
      const dKeySet = new Set(dCards.map((c) => `${c.rank}-${c.suit}`));
      const pCards = draw7Cards(pgDeckRef.current, dKeySet);
      const dHouseWay = computePaiGowHouseWay(dCards, isUnfair, isRigged);

      setPgDealerCards(dCards);
      setPgDealerAutoPush(dHouseWay.isAceHighAutoPush);
      setPgPlayerCards(pCards);
      setPgCardLocations(['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']);
      setPgCardsRevealed(false);

      const nextMap = {
        ...pgMpPlayersRef.current,
        [pid]: { bets: { ...effectiveBets }, cards: pCards, highCards: [], lowCards: [] },
      };
      pgMpPlayersRef.current = nextMap;
      setPgMpPlayers(nextMap);

      if (isFirst) {
        schedulePg(() => {
          if (!dHouseWay.isAceHighAutoPush) {
            setPgDealerHigh(dHouseWay.highCards);
            setPgDealerLow(dHouseWay.lowCards);
            setPgDealerSplitShown(true);
          }
          setPgDealing(false);
          setPgStage('setting');
        }, 650);
      } else {
        if (!dHouseWay.isAceHighAutoPush) {
          setPgDealerHigh(dHouseWay.highCards);
          setPgDealerLow(dHouseWay.lowCards);
          setPgDealerSplitShown(true);
        }
        setPgDealing(false);
        setPgStage('setting');
      }
      return;
    }

    setPgDealerSplitShown(false);
    setPgDealerAutoPush(false);
    setPgDealerHigh([]);
    setPgDealerLow([]);

    // SOLO DEAL
    setPgLastBets({ ...effectiveBets });
    setPgCardsRevealed(true);
    const deck = createPaiGowDeck();
    const dCards = deck.splice(0, 7);
    const pCards = deck.splice(0, 7);
    pgDeckRef.current = deck;
    pgDealerCardsRef.current = dCards;
    pgMpPlayersRef.current = {};

    const dHouseWay = computePaiGowHouseWay(dCards, isUnfair, isRigged);
    const autoPushLabel = dHouseWay.autoPushRank === 12 ? 'Queen-High' : dHouseWay.autoPushRank === 13 ? 'King-High' : 'Ace-High';
    setPgDealerCards(dCards);
    setPgPlayerCards(pCards);
    setPgCardLocations(['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']);
    setPgDealerAutoPush(dHouseWay.isAceHighAutoPush);

    if (dHouseWay.isAceHighAutoPush) {
      // Show all 7 dealer cards briefly, then trigger Automatic Push (side bets still resolve)
      schedulePg(() => {
        const ev = evaluatePgHandOutcome({
          pCards,
          pHighCards: pCards.slice(0, 5),
          pLowCards: pCards.slice(5, 7),
          dCards,
          dHighCards: dHouseWay.highCards,
          dLowCards: dHouseWay.lowCards,
          bets: effectiveBets,
          isAutoPush: true,
          autoPushLabel,
        });
        const startBal = pgStartBankrollRef.current ?? bankroll;
        const newBal = Math.max(0, Math.round(startBal + ev.netProfit));
        updateSessionStats(ev.netProfit, newBal, {
          checkBust: true,
          incrementRound: true,
          mainNetDelta: ev.mainNet,
          sideNetDelta: ev.sideNet,
          gameKey: 'paigow',
        });
        setPgResultBanner({
          type: ev.netProfit > 0 ? 'win' : ev.netProfit < 0 ? 'loss' : 'push',
          netProfit: ev.netProfit,
          text: `AUTOMATIC PUSH · Dealer ${autoPushLabel}`,
          notes: ev.notes,
        });
        setPgDealing(false);
        setPgStage('showdown');
      }, 750);
      return;
    }

    // Guaranteed loss: no setting wins a hand, so settle at once and take the chips.
    if (pgNoWinningSetting(pCards, dHouseWay.highCards, dHouseWay.lowCards)) {
      const hw = computePaiGowHouseWay(pCards, isUnfair, isRigged);
      const lowIds = new Set(hw.lowCards.map((c) => c.id));
      schedulePg(() => {
        setPgDealerHigh(dHouseWay.highCards);
        setPgDealerLow(dHouseWay.lowCards);
        setPgDealerSplitShown(true);
        setPgCardLocations(pCards.map((c) => (lowIds.has(c.id) ? 'lo' : 'hi')));
        const ev = evaluatePgHandOutcome({
          pCards,
          pHighCards: hw.highCards,
          pLowCards: hw.lowCards,
          dCards,
          dHighCards: dHouseWay.highCards,
          dLowCards: dHouseWay.lowCards,
          bets: effectiveBets,
          isAutoPush: false,
        });
        const startBal = pgStartBankrollRef.current ?? bankroll;
        const newBal = Math.max(0, Math.round(startBal + ev.netProfit));
        updateSessionStats(ev.netProfit, newBal, {
          checkBust: true,
          incrementRound: true,
          mainNetDelta: ev.mainNet,
          sideNetDelta: ev.sideNet,
          gameKey: 'paigow',
        });
        setPgResultBanner({
          type: ev.netProfit > 0 ? 'win' : ev.netProfit < 0 ? 'loss' : 'push',
          netProfit: ev.netProfit,
          text: ev.summaryText,
          notes: ev.notes,
        });
        setPgDealing(false);
        setPgStage('showdown');
      }, 650);
      return;
    }

    // First show all 7 dealer cards, then animate moving 2 cards into Dealer's Lo hand
    schedulePg(() => {
      setPgDealerHigh(dHouseWay.highCards);
      setPgDealerLow(dHouseWay.lowCards);
      setPgDealerSplitShown(true);
      setPgDealing(false);
      setPgStage('setting');
    }, 650);
  };

  const handleShowPgCards = () => {
    if (!isMultiplayer || pgDealing) return;
    setPgCardsRevealed(true);
  };

  const handleTogglePgCard = (idx) => {
    if (pgStage !== 'setting' || pgDealing || pgDealerAutoPush) return;
    if (isMultiplayer && !pgCardsRevealed) return;
    setPgCardLocations((prev) => {
      if (prev[idx] === 'lo') {
        return prev.map((loc, i) => (i === idx ? 'hi' : loc));
      }
      const loCount = prev.filter((loc) => loc === 'lo').length;
      if (loCount >= 2) return prev; // Already 2 cards in Lo: do nothing
      return prev.map((loc, i) => (i === idx ? 'lo' : loc));
    });
    setPgError('');
  };

  const handleApplyPgHouseWay = () => {
    if (pgStage !== 'setting' || pgDealing || pgDealerAutoPush || pgPlayerCards.length !== 7) return;
    if (isMultiplayer && !pgCardsRevealed) return;
    const hw = computePaiGowHouseWay(pgPlayerCards, isUnfair, isRigged);
    const lowIds = new Set(hw.lowCards.map((c) => c.id));
    setPgCardLocations(pgPlayerCards.map((c) => (lowIds.has(c.id) ? 'lo' : 'hi')));
    setPgError('');
  };

  const handleSubmitPgHand = () => {
    if (pgStage !== 'setting' || pgDealing) return;
    if (isMultiplayer && !pgCardsRevealed) return;

    const pHighCards = pgPlayerCards.filter((_, i) => pgCardLocations[i] === 'hi');
    const pLowCards = pgPlayerCards.filter((_, i) => pgCardLocations[i] === 'lo');

    if (!pgDealerAutoPush && (pHighCards.length !== 5 || pLowCards.length !== 2)) {
      setPgError('Place exactly 5 cards in Hi (Back) and 2 cards in Lo (Front).');
      return;
    }

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...pgMpPlayersRef.current,
        [pid]: {
          ...pgMpPlayersRef.current[pid],
          highCards: pgDealerAutoPush ? pgPlayerCards.slice(0, 5) : pHighCards,
          lowCards: pgDealerAutoPush ? pgPlayerCards.slice(5, 7) : pLowCards,
        },
      };
      pgMpPlayersRef.current = updatedMap;
      setPgMpPlayers(updatedMap);

      if (mpCurrentBetIndex + 1 < activeBettors.length) {
        const nextIdx = mpCurrentBetIndex + 1;
        const nextPlayer = activeBettors[nextIdx];
        const restored = nextPlayer
          ? getRestorablePgBets(pgLastBetsByPlayer[nextPlayer.id], nextPlayer.bankroll)
          : { bets: { main: 0, aceHigh: 0, fortune: 0 }, texts: { main: '0', aceHigh: '0', fortune: '0' } };
        setMpCurrentBetIndex(nextIdx);
        setPgBets(restored.bets);
        setPgInputTexts(restored.texts);
        setPgPlayerCards([]);
        setPgCardLocations(['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']);
        setPgCardsRevealed(false);
        setPgError('');
        setPgStage('betting');
        return;
      }
      setPgPlayerCards([]);
      setPgCardsRevealed(false);
      finishPgMpRound(updatedMap);
      return;
    }

    // SOLO SHOWDOWN
    const dCards = pgDealerCardsRef.current;
    const dHouseWay = computePaiGowHouseWay(dCards, isUnfair, isRigged);
    const ev = evaluatePgHandOutcome({
      pCards: pgPlayerCards,
      pHighCards,
      pLowCards,
      dCards,
      dHighCards: dHouseWay.highCards,
      dLowCards: dHouseWay.lowCards,
      bets: pgBets,
      isAutoPush: false,
    });

    const startBal = pgStartBankrollRef.current ?? bankroll;
    const newBal = Math.max(0, Math.round(startBal + ev.netProfit));
    updateSessionStats(ev.netProfit, newBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta: ev.mainNet,
      sideNetDelta: ev.sideNet,
      gameKey: 'paigow',
    });

    setPgResultBanner({
      type: ev.netProfit > 0 ? 'win' : ev.netProfit < 0 ? 'loss' : 'push',
      netProfit: ev.netProfit,
      text: ev.summaryText,
      notes: ev.notes,
    });
    setPgStage('showdown');
  };

  const handleNextPgHand = () => {
    if (pgDealing) return;
    clearPgTimeouts();
    pgDeckRef.current = [];
    pgDealerCardsRef.current = [];
    pgMpPlayersRef.current = {};
    setPgStage('betting');
    setPgResultBanner(null);
    setPgPlayerCards([]);
    setPgCardLocations(['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']);
    setPgDealerCards([]);
    setPgDealerHigh([]);
    setPgDealerLow([]);
    setPgDealerSplitShown(false);
    setPgDealerAutoPush(false);
    setPgError('');
    const restored = getRestorablePgBets(pgLastBets, bankroll);
    setPgBets(restored.bets);
    setPgInputTexts(restored.texts);
  };

  // ==========================================
  // MISSISSIPPI STUD HANDLERS
  // ==========================================
  const getMsBetMax = (betType) => {
    if (betType === 'bonus3') return currentMsTier.maxBet;
    return currentMsTier.maxBet;
  };

  const handleAddMsChip = (betType, chipVal) => {
    if (msStage !== 'betting' || msDealing) return;
    const lowChip = currentMsTier.chips[0];
    const max = getMsBetMax(betType);

    if (chipVal === 'clear') {
      setMsBets((prev) => ({ ...prev, [betType]: 0 }));
      setMsInputTexts((prev) => ({ ...prev, [betType]: '0' }));
      setMsError('');
      return;
    }

    if (betType === 'ante') {
      const availAfterBonus = Math.max(0, bankroll - (msBets.bonus3 || 0));
      if (chipVal === 'max') {
        const fourStreetMax = Math.floor(availAfterBonus / 4);
        const targetPool = fourStreetMax >= currentMsTier.minBet ? fourStreetMax : availAfterBonus;
        const maxAllowed = adjustBetToConstraints(Math.min(max, targetPool), {
          minBet: currentMsTier.minBet,
          maxBet: max,
          step: lowChip,
          maxBankroll: availAfterBonus,
        });
        if (maxAllowed <= 0) {
          setMsError(`Need at least ${money(currentMsTier.minBet)} bankroll for Ante.`);
          return;
        }
        setMsBets((prev) => ({ ...prev, ante: maxAllowed }));
        setMsInputTexts((prev) => ({ ...prev, ante: money(maxAllowed) }));
      } else {
        const current = msBets.ante || 0;
        const rawNext = current === 0 ? Math.max(currentMsTier.minBet, chipVal) : current + chipVal;
        const next = adjustBetToConstraints(rawNext, {
          minBet: currentMsTier.minBet,
          maxBet: max,
          step: lowChip,
          maxBankroll: availAfterBonus,
        });
        if (next <= 0) {
          setMsError(`Need at least ${money(currentMsTier.minBet)} bankroll for Ante.`);
          return;
        }
        setMsBets((prev) => ({ ...prev, ante: next }));
        setMsInputTexts((prev) => ({ ...prev, ante: money(next) }));
      }
    } else if (betType === 'bonus3') {
      const availAfterAnte = Math.max(0, bankroll - (msBets.ante || 0));
      const target = chipVal === 'max' ? Math.min(max, availAfterAnte) : (msBets.bonus3 || 0) + chipVal;
      const next = adjustBetToConstraints(target, {
        minBet: lowChip,
        maxBet: max,
        step: lowChip,
        maxBankroll: availAfterAnte,
      });
      if (next <= 0) return;
      setMsBets((prev) => ({ ...prev, bonus3: next }));
      setMsInputTexts((prev) => ({ ...prev, bonus3: money(next) }));
    }
    setMsError('');
  };

  const handleMsInputChange = (betType, text) => {
    if (msStage !== 'betting' || msDealing) return;
    const rawVal = parseBetInput(text);
    const max = getMsBetMax(betType);
    if (betType === 'ante') {
      const maxAllowed = Math.min(max, Math.max(0, bankroll - (msBets.bonus3 || 0)));
      const val = Math.min(Math.max(0, rawVal), maxAllowed);
      setMsBets((prev) => ({ ...prev, ante: val }));
      setMsInputTexts((prev) => ({ ...prev, ante: text }));
    } else if (betType === 'bonus3') {
      const maxAllowed = Math.min(max, Math.max(0, bankroll - (msBets.ante || 0)));
      const val = Math.min(Math.max(0, rawVal), maxAllowed);
      setMsBets((prev) => ({ ...prev, bonus3: val }));
      setMsInputTexts((prev) => ({ ...prev, bonus3: text }));
    }
    setMsError('');
  };

  const handleMsInputBlur = (betType) => {
    if (msStage !== 'betting' || msDealing) return;
    const lowChip = currentMsTier.chips[0];
    const max = getMsBetMax(betType);
    const rawVal = parseBetInput(msInputTexts[betType]);
    if (rawVal <= 0) {
      setMsBets((prev) => ({ ...prev, [betType]: 0 }));
      setMsInputTexts((prev) => ({ ...prev, [betType]: '0' }));
      return;
    }
    if (betType === 'ante') {
      const adj = adjustBetToConstraints(rawVal, {
        minBet: currentMsTier.minBet,
        maxBet: max,
        step: lowChip,
        maxBankroll: Math.max(0, bankroll - (msBets.bonus3 || 0)),
      });
      setMsBets((prev) => ({ ...prev, ante: adj }));
      setMsInputTexts((prev) => ({ ...prev, ante: money(adj) }));
    } else if (betType === 'bonus3') {
      const adj = adjustBetToConstraints(rawVal, {
        minBet: lowChip,
        maxBet: max,
        step: lowChip,
        maxBankroll: Math.max(0, bankroll - (msBets.ante || 0)),
      });
      setMsBets((prev) => ({ ...prev, bonus3: adj }));
      setMsInputTexts((prev) => ({ ...prev, bonus3: money(adj) }));
    }
  };

  const handleClearMsBet = (betType) => {
    if (msStage !== 'betting' || msDealing) return;
    setMsBets((prev) => ({ ...prev, [betType]: 0 }));
    setMsInputTexts((prev) => ({ ...prev, [betType]: '0' }));
    setMsError('');
  };

  const handleClearAllMsBets = () => {
    if (msStage !== 'betting' || msDealing) return;
    setMsBets({ ante: 0, bonus3: 0, street3: 0, street4: 0, street5: 0 });
    setMsInputTexts({ ante: '0', bonus3: '0' });
    setMsError('');
  };

  const handleRebetMs = () => {
    if (msStage !== 'betting' || msDealing) return;
    const prevPlayerBets = isMultiplayer && currentMpBettor
      ? (msLastBetsByPlayer[currentMpBettor.id] || msLastBets)
      : msLastBets;
    const ante = Math.max(0, Math.round(prevPlayerBets?.ante || 0));
    const bonus3 = Math.max(0, Math.round(prevPlayerBets?.bonus3 || 0));
    if (ante + bonus3 <= 0) return;
    if (ante + bonus3 > bankroll) {
      setMsError('Insufficient bankroll for Same Bet');
      return;
    }
    setMsBets({ ante, bonus3, street3: 0, street4: 0, street5: 0 });
    setMsInputTexts({ ante: money(ante), bonus3: money(bonus3) });
    setMsError('');
  };

  const evaluateMsHandOutcome = ({ pCards, commCards, bets, foldedStreet, isUnfairMode, isRiggedMode = false }) => {
    const anteWager = bets.ante || 0;
    const bonus3Wager = bets.bonus3 || 0;
    const street3Wager = bets.street3 || 0;
    const street4Wager = bets.street4 || 0;
    const street5Wager = bets.street5 || 0;
    const mainInvested = anteWager + street3Wager + street4Wager + street5Wager;
    const sideInvested = bonus3Wager;
    const notes = [];

    let mainReturns = 0;
    let handEval = /** @type {any} */ (null);
    let summaryText = '';

    if (foldedStreet) {
      notes.push(`Folded on ${foldedStreet}: Main -${money(mainInvested)}`);
      summaryText = 'FOLDED';
    } else {
      handEval = evaluateMississippiStudHand([...pCards, ...commCards], isUnfairMode, isRiggedMode, isAdvantage);
      if (handEval.win) {
        const profit = Math.round(mainInvested * handEval.mult);
        mainReturns = mainInvested + profit;
        notes.push(`${handEval.handName} (${handEval.mult === 1.5 ? '3:2' : `${handEval.mult}:1`}): +${money(profit)}`);
        summaryText = `WIN (${handEval.mult === 1.5 ? '3:2' : `${handEval.mult}:1`})`;
      } else if (handEval.push) {
        mainReturns = mainInvested;
        notes.push(`${handEval.handName}: Push`);
        summaryText = 'PUSH';
      } else {
        mainReturns = 0;
        notes.push(`${handEval.handName}: -${money(mainInvested)}`);
        summaryText = 'LOSS';
      }
    }

    let sideReturns = 0;
    let bonusEval = /** @type {any} */ (null);
    if (bonus3Wager > 0) {
      bonusEval = evaluateMsThreeCardBonus(commCards, isUnfairMode, isRiggedMode);
      if (bonusEval.win) {
        const winAmt = Math.round(bonus3Wager * bonusEval.mult);
        sideReturns = bonus3Wager + winAmt;
        notes.push(`3 Card Bonus (${bonusEval.name} ${bonusEval.mult}:1): +${money(winAmt)}`);
      } else {
        notes.push(`3 Card Bonus (${bonusEval.name}): -${money(bonus3Wager)}`);
      }
    }

    const totalInvested = mainInvested + sideInvested;
    const returns = Math.round(mainReturns + sideReturns);
    const mainNet = Math.round(mainReturns - mainInvested);
    const sideNet = Math.round(sideReturns - sideInvested);
    const netProfit = Math.round(returns - totalInvested);

    return {
      handEval,
      bonusEval,
      returns,
      totalInvested,
      mainInvested,
      sideInvested,
      mainNet,
      sideNet,
      netProfit,
      notes,
      summaryText,
    };
  };

  const revealMsCommunityIndicesSequentially = (indices, onComplete) => {
    if (!indices || indices.length === 0) {
      onComplete(msCommunityCardsRef.current.map((c) => ({ ...c, hidden: false })));
      return;
    }
    setMsDealing(true);
    let stepIdx = 0;
    const revealNext = () => {
      const targetIdx = indices[stepIdx];
      const nextBoard = msCommunityCardsRef.current.map((c, idx) =>
        idx === targetIdx ? { ...c, hidden: false } : c
      );
      msCommunityCardsRef.current = nextBoard;
      setMsCommunityCards(nextBoard);
      stepIdx += 1;
      if (stepIdx < indices.length) {
        scheduleMs(revealNext, 340);
      } else {
        scheduleMs(() => onComplete(nextBoard), 260);
      }
    };
    scheduleMs(revealNext, 260);
  };

  const resolveMsSoloShowdown = (pCards, commCardsRevealed, betsObj, foldedStreet = /** @type {string | null} */ (null)) => {
    const ev = evaluateMsHandOutcome({
      pCards,
      commCards: commCardsRevealed,
      bets: betsObj,
      foldedStreet,
      isUnfairMode: isUnfair,
      isRiggedMode: isRigged,
    });
    const startBal = msStartBankrollRef.current ?? bankroll;
    const newBal = Math.max(0, Math.round(startBal + ev.netProfit));
    updateSessionStats(ev.netProfit, newBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta: ev.mainNet,
      sideNetDelta: ev.sideNet,
      gameKey: 'mississippistud',
    });
    setMsResultBanner({
      type: ev.netProfit > 0 ? 'win' : ev.netProfit < 0 ? 'loss' : 'push',
      netProfit: ev.netProfit,
      text: ev.summaryText,
      handName: ev.handEval?.handName || (foldedStreet ? `Folded (${foldedStreet})` : ''),
      bonusName: ev.bonusEval ? (ev.bonusEval.win ? `${ev.bonusEval.name} (${ev.bonusEval.mult}:1)` : ev.bonusEval.name) : '',
      notes: ev.notes,
    });
    setMsDealing(false);
    setMsStage('showdown');
  };

  const finishMsMpRound = (finalPlayersMap, commCardsRevealed) => {
    const roundResultsList = activeBettors.map((p) => {
      const pData = finalPlayersMap[p.id];
      if (!pData) {
        return {
          playerId: p.id,
          playerName: p.name,
          totalBet: 0,
          totalPayout: 0,
          mainPlaced: 0,
          mainReturns: 0,
          mainNet: 0,
          sidePlaced: 0,
          sideReturns: 0,
          sideNet: 0,
          netProfit: 0,
          summaryText: '0',
        };
      }
      const ev = evaluateMsHandOutcome({
        pCards: pData.cards,
        commCards: commCardsRevealed,
        bets: pData.bets,
        foldedStreet: pData.foldedStreet || null,
        isUnfairMode: isUnfair,
        isRiggedMode: isRigged,
      });
      return {
        playerId: p.id,
        playerName: p.name,
        totalBet: ev.totalInvested,
        totalPayout: ev.returns,
        mainPlaced: ev.mainInvested,
        mainReturns: ev.mainNet + ev.mainInvested,
        mainNet: ev.mainNet,
        sidePlaced: ev.sideInvested,
        sideReturns: ev.sideNet + ev.sideInvested,
        sideNet: ev.sideNet,
        netProfit: ev.netProfit,
        summaryText: ev.summaryText,
      };
    });

    const tableNet = Math.round(roundResultsList.reduce((s, r) => s + r.netProfit, 0));
    const tableMainNet = Math.round(roundResultsList.reduce((s, r) => s + (r.mainNet || 0), 0));
    const tableSideNet = Math.round(roundResultsList.reduce((s, r) => s + (r.sideNet || 0), 0));
    const playerBreakdownNotes = roundResultsList.map(
      (r) => `${r.playerName}: ${r.summaryText} (${r.netProfit >= 0 ? `+${money(r.netProfit)}` : `-${money(Math.abs(r.netProfit))}`})`
    );

    setSessions((prev) => {
      const updated = prev.map((s) => {
        if (s.id === activeSessionId && s.mode === 'friends') {
          let dealerNetHouseChange = 0;
          const updatedPlayers = (s.players || []).map((p) => {
            const res = roundResultsList.find((r) => r.playerId === p.id);
            if (res) {
              const newBal = Math.max(0, Math.round(p.bankroll + res.netProfit));
              dealerNetHouseChange -= res.netProfit;
              const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
              return {
                ...p,
                bankroll: newBal,
                roundsPlayed: (p.roundsPlayed || 0) + 1,
                biggestWin: Math.max(p.biggestWin || 0, res.netProfit > 0 ? res.netProfit : 0),
                biggestLoss: Math.max(p.biggestLoss || 0, res.netProfit < 0 ? Math.abs(res.netProfit) : 0),
                peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                gameStats: addGameStatDelta(p.gameStats, 'mississippistud', res.mainNet || 0, res.sideNet || 0, 1),
                chipHistory: [...pHist, newBal].slice(-200),
                status: newBal <= 0 ? 'completed' : p.status || 'active',
              };
            }
            return p;
          });

          let finalPlayers = updatedPlayers;
          if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
            finalPlayers = updatedPlayers.map((p) => {
              if (p.name === s.assignedDealer) {
                const newBal = Math.max(0, Math.round(p.bankroll + dealerNetHouseChange));
                const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                return {
                  ...p,
                  bankroll: newBal,
                  roundsPlayed: (p.roundsPlayed || 0) + 1,
                  biggestWin: Math.max(p.biggestWin || 0, dealerNetHouseChange > 0 ? dealerNetHouseChange : 0),
                  biggestLoss: Math.max(p.biggestLoss || 0, dealerNetHouseChange < 0 ? Math.abs(dealerNetHouseChange) : 0),
                  peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                  gameStats: addGameStatDelta(p.gameStats, 'mississippistud', -tableMainNet, -tableSideNet, 1),
                  chipHistory: [...dHist, newBal].slice(-200),
                };
              }
              return p;
            });
          }

          const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
          const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

          return {
            ...s,
            players: finalPlayers,
            roundsPlayed: (s.roundsPlayed || 0) + 1,
            gameStats: addGameStatDelta(s.gameStats, 'mississippistud', tableMainNet, tableSideNet, 1),
            chipHistory: [...sessHist, totalGroupChips].slice(-400),
            lastPlayed: Date.now(),
          };
        }
        return s;
      });
      persistCasinoSessions(updated, activeSessionId);
      return updated;
    });

    const bonusEval = evaluateMsThreeCardBonus(commCardsRevealed, isUnfair, isRigged);
    setMsResultBanner({
      type: tableNet > 0 ? 'win' : tableNet < 0 ? 'loss' : 'push',
      netProfit: tableNet,
      text: 'Table Showdown',
      bonusName: bonusEval.win ? `${bonusEval.name} (${bonusEval.mult}:1)` : bonusEval.name,
      notes: playerBreakdownNotes,
    });
    setMsDealing(false);
    setMsStage('showdown');
    scheduleMs(() => {
      setMpRoundResults(roundResultsList);
      setMpStage('results');
    }, 1000);
  };

  const advanceMsMpAfterStreet3 = (updatedPlayersMap) => {
    if (mpCurrentBetIndex + 1 < activeBettors.length) {
      const nextIdx = mpCurrentBetIndex + 1;
      const nextPlayer = activeBettors[nextIdx];
      const restored = nextPlayer
        ? getRestorableMsBets(msLastBetsByPlayer[nextPlayer.id], nextPlayer.bankroll)
        : { bets: { ante: 0, bonus3: 0, street3: 0, street4: 0, street5: 0 }, texts: { ante: '0', bonus3: '0' } };
      setMpCurrentBetIndex(nextIdx);
      setMsBets(restored.bets);
      setMsInputTexts(restored.texts);
      setMsPlayerCards([]);
      setMsCardsRevealed(false);
      setMsError('');
      setMsStage('betting');
      return;
    }

    setMpStage('action');
    setMsPlayerCards([]);
    setMsCardsRevealed(false);
    const street4Queue = activeBettors.filter((p) => !updatedPlayersMap[p.id]?.foldedStreet).map((p) => p.id);

    if (street4Queue.length === 0) {
      revealMsCommunityIndicesSequentially([0, 1, 2], (revealedBoard) => {
        finishMsMpRound(updatedPlayersMap, revealedBoard);
      });
      return;
    }

    revealMsCommunityIndicesSequentially([0], () => {
      const firstId = street4Queue[0];
      const firstData = updatedPlayersMap[firstId];
      setMsMpQueue(street4Queue);
      setMsMpQueueIdx(0);
      setMsBets({ ...firstData.bets });
      setMsInputTexts({
        ante: String(firstData.bets.ante || 0),
        bonus3: String(firstData.bets.bonus3 || 0),
      });
      setMsPlayerCards(firstData.cards.map((c) => ({ ...c, hidden: true })));
      setMsCardsRevealed(false);
      setMsDealing(false);
      setMsStage('street4');
    });
  };

  const advanceMsMpAfterStreet4 = (updatedPlayersMap) => {
    if (msMpQueueIdx + 1 < msMpQueue.length) {
      const nextIdx = msMpQueueIdx + 1;
      const nextId = msMpQueue[nextIdx];
      const nextData = updatedPlayersMap[nextId];
      setMsMpQueueIdx(nextIdx);
      setMsBets({ ...nextData.bets });
      setMsInputTexts({
        ante: String(nextData.bets.ante || 0),
        bonus3: String(nextData.bets.bonus3 || 0),
      });
      setMsPlayerCards(nextData.cards.map((c) => ({ ...c, hidden: true })));
      setMsCardsRevealed(false);
      return;
    }

    setMsPlayerCards([]);
    setMsCardsRevealed(false);
    const street5Queue = activeBettors.filter((p) => !updatedPlayersMap[p.id]?.foldedStreet).map((p) => p.id);

    if (street5Queue.length === 0) {
      revealMsCommunityIndicesSequentially([1, 2], (revealedBoard) => {
        finishMsMpRound(updatedPlayersMap, revealedBoard);
      });
      return;
    }

    revealMsCommunityIndicesSequentially([1], () => {
      const firstId = street5Queue[0];
      const firstData = updatedPlayersMap[firstId];
      setMsMpQueue(street5Queue);
      setMsMpQueueIdx(0);
      setMsBets({ ...firstData.bets });
      setMsInputTexts({
        ante: String(firstData.bets.ante || 0),
        bonus3: String(firstData.bets.bonus3 || 0),
      });
      setMsPlayerCards(firstData.cards.map((c) => ({ ...c, hidden: true })));
      setMsCardsRevealed(false);
      setMsDealing(false);
      setMsStage('street5');
    });
  };

  const advanceMsMpAfterStreet5 = (updatedPlayersMap) => {
    if (msMpQueueIdx + 1 < msMpQueue.length) {
      const nextIdx = msMpQueueIdx + 1;
      const nextId = msMpQueue[nextIdx];
      const nextData = updatedPlayersMap[nextId];
      setMsMpQueueIdx(nextIdx);
      setMsBets({ ...nextData.bets });
      setMsInputTexts({
        ante: String(nextData.bets.ante || 0),
        bonus3: String(nextData.bets.bonus3 || 0),
      });
      setMsPlayerCards(nextData.cards.map((c) => ({ ...c, hidden: true })));
      setMsCardsRevealed(false);
      return;
    }

    setMsPlayerCards([]);
    setMsCardsRevealed(false);
    revealMsCommunityIndicesSequentially([2], (revealedBoard) => {
      finishMsMpRound(updatedPlayersMap, revealedBoard);
    });
  };

  const handleDealMs = () => {
    if (msDealing || msStage !== 'betting') return;
    const lowChip = currentMsTier.chips[0];
    const rawAnte = parseBetInput(msInputTexts.ante) || msBets.ante || 0;
    const rawBonus3 = parseBetInput(msInputTexts.bonus3) || msBets.bonus3 || 0;

    const normAnte = rawAnte > 0
      ? adjustBetToConstraints(rawAnte, {
          minBet: currentMsTier.minBet,
          maxBet: currentMsTier.maxBet,
          step: lowChip,
          maxBankroll: bankroll,
        })
      : 0;
    const normBonus3 = rawBonus3 > 0
      ? adjustBetToConstraints(rawBonus3, {
          minBet: lowChip,
          maxBet: currentMsTier.maxBet,
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - normAnte),
        })
      : 0;

    const effectiveBets = { ante: normAnte, bonus3: normBonus3, street3: 0, street4: 0, street5: 0 };
    if (normAnte !== msBets.ante || normBonus3 !== msBets.bonus3) {
      setMsBets(effectiveBets);
      setMsInputTexts({ ante: money(normAnte), bonus3: money(normBonus3) });
    }

    if (normAnte <= 0) {
      setMsError(`Place at least ${money(currentMsTier.minBet)} on Ante to deal.`);
      return;
    }
    if (normAnte + normBonus3 > bankroll) {
      setMsError('Insufficient bankroll for Ante + 3 Card Bonus wagers.');
      return;
    }

    clearMsTimeouts();
    setMsDealing(true);
    setMsResultBanner(null);
    setMsError('');
    msStartBankrollRef.current = bankroll;

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      setMsLastBetsByPlayer((prev) => ({ ...prev, [pid]: { ante: normAnte, bonus3: normBonus3 } }));
      const isFirstMpPlayer = Object.keys(msMpPlayersRef.current).length === 0;
      if (isFirstMpPlayer) {
        msDeckRef.current = create1DeckShoe();
        msMpPlayersRef.current = {};
        const c1 = { ...drawUniqueMsCard(msDeckRef.current), hidden: true };
        const c2 = { ...drawUniqueMsCard(msDeckRef.current, [c1]), hidden: true };
        const c3 = { ...drawUniqueMsCard(msDeckRef.current, [c1, c2]), hidden: true };
        msCommunityCardsRef.current = [c1, c2, c3];
        setMsCommunityCards([]);
      }

      const roundDeck = msDeckRef.current.length >= 6 ? [...msDeckRef.current] : create1DeckShoe();
      const p1 = drawUniqueMsCard(roundDeck);
      const p2 = drawUniqueMsCard(roundDeck, [p1]);
      msDeckRef.current = roundDeck;

      const playerEntry = {
        bets: { ...effectiveBets },
        cards: [p1, p2],
        foldedStreet: null,
      };
      const nextMap = { ...msMpPlayersRef.current, [pid]: playerEntry };
      msMpPlayersRef.current = nextMap;
      setMsMpPlayers(nextMap);
      setMsPlayerCards([]);
      setMsCardsRevealed(false);

      if (isFirstMpPlayer) {
        const commHidden = msCommunityCardsRef.current;
        scheduleMs(() => setMsPlayerCards([{ ...p1, hidden: true }]), 160);
        scheduleMs(() => setMsCommunityCards([commHidden[0]]), 300);
        scheduleMs(() => setMsPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }]), 440);
        scheduleMs(() => {
          setMsCommunityCards(commHidden);
          setMsDealing(false);
          setMsStage('street3');
        }, 620);
      } else {
        scheduleMs(() => setMsPlayerCards([{ ...p1, hidden: true }]), 160);
        scheduleMs(() => {
          setMsPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }]);
          setMsDealing(false);
          setMsStage('street3');
        }, 360);
      }
      return;
    }

    // SOLO DEAL
    setMsLastBets({ ante: normAnte, bonus3: normBonus3 });
    setMsCardsRevealed(true);
    msMpPlayersRef.current = {};
    msCommunityCardsRef.current = [];

    const deck = create1DeckShoe();
    const p1 = drawUniqueMsCard(deck);
    const p2 = drawUniqueMsCard(deck, [p1]);
    const c1 = { ...drawUniqueMsCard(deck, [p1, p2]), hidden: true };
    const c2 = { ...drawUniqueMsCard(deck, [p1, p2, c1]), hidden: true };
    const c3 = { ...drawUniqueMsCard(deck, [p1, p2, c1, c2]), hidden: true };

    msDeckRef.current = deck;
    msCommunityCardsRef.current = [c1, c2, c3];
    setMsPlayerCards([]);
    setMsCommunityCards([]);

    scheduleMs(() => setMsPlayerCards([p1]), 160);
    scheduleMs(() => setMsCommunityCards([c1]), 300);
    scheduleMs(() => setMsPlayerCards([p1, p2]), 440);
    scheduleMs(() => {
      setMsCommunityCards([c1, c2, c3]);
      setMsDealing(false);
      setMsStage('street3');
    }, 620);
  };

  const handleShowMsCards = () => {
    if (!isMultiplayer || msDealing) return;
    const pid = currentMpBettor?.id;
    const playerCards = pid && msMpPlayersRef.current[pid]?.cards
      ? msMpPlayersRef.current[pid].cards
      : msPlayerCards.map((c) => ({ ...c, hidden: false }));
    setMsPlayerCards(playerCards.map((c) => ({ ...c, hidden: false })));
    setMsCardsRevealed(true);
  };

  const handleMsStreetBet = (multiplier) => {
    if (msDealing || !['street3', 'street4', 'street5'].includes(msStage)) return;
    if (isMultiplayer && !msCardsRevealed) return;
    const streetWager = (msBets.ante || 0) * multiplier;
    const committed = (msBets.ante || 0) + (msBets.bonus3 || 0) + (msBets.street3 || 0) + (msBets.street4 || 0) + (msBets.street5 || 0);
    if (committed + streetWager > bankroll) {
      setMsError(`Insufficient bankroll to bet ${multiplier}x (${money(streetWager)}).`);
      return;
    }
    setMsError('');
    const nextBets = { ...msBets, [msStage]: streetWager };
    setMsBets(nextBets);

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...msMpPlayersRef.current,
        [pid]: {
          ...msMpPlayersRef.current[pid],
          bets: nextBets,
        },
      };
      msMpPlayersRef.current = updatedMap;
      setMsMpPlayers(updatedMap);
      if (msStage === 'street3') advanceMsMpAfterStreet3(updatedMap);
      else if (msStage === 'street4') advanceMsMpAfterStreet4(updatedMap);
      else advanceMsMpAfterStreet5(updatedMap);
      return;
    }

    // SOLO STREET PROGRESSION
    if (msStage === 'street3') {
      revealMsCommunityIndicesSequentially([0], () => {
        setMsDealing(false);
        setMsStage('street4');
      });
    } else if (msStage === 'street4') {
      revealMsCommunityIndicesSequentially([1], () => {
        setMsDealing(false);
        setMsStage('street5');
      });
    } else {
      revealMsCommunityIndicesSequentially([2], (revealedBoard) => {
        resolveMsSoloShowdown(msPlayerCards, revealedBoard, nextBets, null);
      });
    }
  };

  const handleMsFold = () => {
    if (msDealing || !['street3', 'street4', 'street5'].includes(msStage)) return;
    if (isMultiplayer && !msCardsRevealed) return;
    setMsError('');
    const streetLabel = msStage === 'street3' ? '3rd Street' : msStage === 'street4' ? '4th Street' : '5th Street';

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      const updatedMap = {
        ...msMpPlayersRef.current,
        [pid]: {
          ...msMpPlayersRef.current[pid],
          foldedStreet: streetLabel,
        },
      };
      msMpPlayersRef.current = updatedMap;
      setMsMpPlayers(updatedMap);
      if (msStage === 'street3') advanceMsMpAfterStreet3(updatedMap);
      else if (msStage === 'street4') advanceMsMpAfterStreet4(updatedMap);
      else advanceMsMpAfterStreet5(updatedMap);
      return;
    }

    const toReveal = msStage === 'street3' ? [0, 1, 2] : msStage === 'street4' ? [1, 2] : [2];
    revealMsCommunityIndicesSequentially(toReveal, (revealedBoard) => {
      resolveMsSoloShowdown(msPlayerCards, revealedBoard, msBets, streetLabel);
    });
  };

  const handleNextMsHand = () => {
    if (msDealing) return;
    clearMsTimeouts();
    msDeckRef.current = [];
    msCommunityCardsRef.current = [];
    msMpPlayersRef.current = {};
    setMsStage('betting');
    setMsResultBanner(null);
    setMsPlayerCards([]);
    setMsCommunityCards([]);
    setMsMpPlayers({});
    setMsMpQueue([]);
    setMsMpQueueIdx(0);
    setMsCardsRevealed(true);
    setMsError('');
    const restored = getRestorableMsBets(msLastBets, bankroll);
    setMsBets(restored.bets);
    setMsInputTexts(restored.texts);
  };

  // ==========================================
  // LET IT RIDE HANDLERS
  // ==========================================
  const handleAddLirChip = (spot, chipVal) => {
    if (lirStage !== 'betting' || lirDealing) return;
    if (lirSelectedChip === 'clear' || chipVal === 'clear') {
      handleClearLirBet(spot);
      return;
    }
    const lowChip = currentLirTier.chips[0];
    const max = currentLirTier.maxBet;
    if (spot === 'base') {
      const current = lirBets.base || 0;
      const maxBankrollBase = Math.floor(Math.max(0, bankroll - (lirBets.bonus3 || 0)) / 3);
      const rawTarget = (chipVal === 'max' || lirSelectedChip === 'max')
        ? Math.min(max, maxBankrollBase)
        : current + (Number(chipVal) || 0);
      const next = adjustBetToConstraints(rawTarget, {
        minBet: currentLirTier.minBet,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollBase,
      });
      if (next <= 0) {
        if (rawTarget > 0) {
          setLirError(`Insufficient bankroll for 3 equal spots (min ${money((currentLirTier.minBet * 3))}).`);
        }
        return;
      }
      setLirBets((prev) => ({ ...prev, base: next }));
      setLirInputTexts((prev) => ({ ...prev, base: money(next) }));
    } else if (spot === 'bonus3') {
      const current = lirBets.bonus3 || 0;
      const maxBankrollBonus = Math.max(0, bankroll - (lirBets.base || 0) * 3);
      const rawTarget = (chipVal === 'max' || lirSelectedChip === 'max')
        ? Math.min(max, maxBankrollBonus)
        : current + (Number(chipVal) || 0);
      const next = adjustBetToConstraints(rawTarget, {
        minBet: lowChip,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollBonus,
      });
      if (next <= 0) return;
      setLirBets((prev) => ({ ...prev, bonus3: next }));
      setLirInputTexts((prev) => ({ ...prev, bonus3: money(next) }));
    }
    setLirError('');
  };

  const handleLirInputChange = (spot, text) => {
    if (lirStage !== 'betting' || lirDealing) return;
    const rawVal = parseBetInput(text);
    const max = currentLirTier.maxBet;
    if (spot === 'base') {
      const maxAllowed = Math.min(max, Math.floor(Math.max(0, bankroll - (lirBets.bonus3 || 0)) / 3));
      const val = Math.min(Math.max(0, rawVal), Math.max(0, maxAllowed));
      setLirBets((prev) => ({ ...prev, base: val }));
      setLirInputTexts((prev) => ({ ...prev, base: text }));
    } else if (spot === 'bonus3') {
      const maxAllowed = Math.min(max, Math.max(0, bankroll - (lirBets.base || 0) * 3));
      const val = Math.min(Math.max(0, rawVal), Math.max(0, maxAllowed));
      setLirBets((prev) => ({ ...prev, bonus3: val }));
      setLirInputTexts((prev) => ({ ...prev, bonus3: text }));
    }
    setLirError('');
  };

  const handleLirInputBlur = (spot) => {
    if (lirStage !== 'betting' || lirDealing) return;
    const lowChip = currentLirTier.chips[0];
    const max = currentLirTier.maxBet;
    const rawVal = parseBetInput(lirInputTexts[spot]);
    if (rawVal <= 0) {
      setLirBets((prev) => ({ ...prev, [spot]: 0 }));
      setLirInputTexts((prev) => ({ ...prev, [spot]: '0' }));
      return;
    }
    if (spot === 'base') {
      const maxBankrollBase = Math.floor(Math.max(0, bankroll - (lirBets.bonus3 || 0)) / 3);
      const adj = adjustBetToConstraints(rawVal, {
        minBet: currentLirTier.minBet,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollBase,
      });
      setLirBets((prev) => ({ ...prev, base: adj }));
      setLirInputTexts((prev) => ({ ...prev, base: money(adj) }));
    } else if (spot === 'bonus3') {
      const maxBankrollBonus = Math.max(0, bankroll - (lirBets.base || 0) * 3);
      const adj = adjustBetToConstraints(rawVal, {
        minBet: lowChip,
        maxBet: max,
        step: lowChip,
        maxBankroll: maxBankrollBonus,
      });
      setLirBets((prev) => ({ ...prev, bonus3: adj }));
      setLirInputTexts((prev) => ({ ...prev, bonus3: money(adj) }));
    }
  };

  const handleClearLirBet = (spot) => {
    if (lirStage !== 'betting' || lirDealing) return;
    setLirBets((prev) => ({ ...prev, [spot]: 0 }));
    setLirInputTexts((prev) => ({ ...prev, [spot]: '0' }));
    setLirError('');
  };

  const handleClearAllLirBets = () => {
    if (lirStage !== 'betting' || lirDealing) return;
    setLirBets({ base: 0, bonus3: 0 });
    setLirInputTexts({ base: '0', bonus3: '0' });
    setLirError('');
  };

  const handleRebetLir = () => {
    if (lirStage !== 'betting' || lirDealing) return;
    const prevPlayerBets = isMultiplayer && currentMpBettor
      ? (lirLastBetsByPlayer[currentMpBettor.id] || lirLastBets)
      : lirLastBets;
    const base = Math.max(0, Math.round(prevPlayerBets?.base || 0));
    const bonus3 = Math.max(0, Math.round(prevPlayerBets?.bonus3 || 0));
    if (base + bonus3 <= 0) return;
    if (base * 3 + bonus3 > bankroll) {
      setLirError('Insufficient bankroll for Same Bet.');
      return;
    }
    setLirBets({ base, bonus3 });
    setLirInputTexts({ base: money(base), bonus3: money(bonus3) });
    setLirError('');
  };

  const evaluateLirHandOutcome = ({ pCards, commCards, baseBet, bonus3Bet, spot1Active, spot2Active, isUnfairMode, isRiggedMode }) => {
    const activeSpots = (spot1Active ? 1 : 0) + (spot2Active ? 1 : 0) + 1;
    const mainInvested = (baseBet || 0) * activeSpots;
    const sideInvested = bonus3Bet || 0;
    const notes = [];

    const handEval = evaluateLetItRideHand([...pCards, ...commCards], isUnfairMode, isRiggedMode, isAdvantage);
    let mainReturns = 0;
    let summaryText = '';

    if (handEval.win) {
      const mainProfit = Math.round(mainInvested * handEval.mult);
      mainReturns = mainInvested + mainProfit;
      notes.push(`${handEval.handName} (${handEval.mult}:1 × ${activeSpots} ${activeSpots === 1 ? 'bet' : 'bets'}): +${money(mainProfit)}`);
      summaryText = `WIN (${handEval.mult}:1)`;
    } else {
      mainReturns = 0;
      notes.push(`${handEval.handName} (${activeSpots} ${activeSpots === 1 ? 'bet' : 'bets'}): -${money(mainInvested)}`);
      summaryText = 'LOSS';
    }

    let sideReturns = 0;
    let bonusEval = /** @type {any} */ (null);
    if (sideInvested > 0) {
      bonusEval = evaluateLirThreeCardBonus(pCards, isUnfairMode, isRiggedMode);
      if (bonusEval.win) {
        const winAmt = Math.round(sideInvested * bonusEval.mult);
        sideReturns = sideInvested + winAmt;
        notes.push(`3 Card Bonus (${bonusEval.name} ${bonusEval.mult}:1): +${money(winAmt)}`);
      } else {
        notes.push(`3 Card Bonus (${bonusEval.name}): -${money(sideInvested)}`);
      }
    }

    const totalInvested = mainInvested + sideInvested;
    const returns = Math.round(mainReturns + sideReturns);
    const mainNet = Math.round(mainReturns - mainInvested);
    const sideNet = Math.round(sideReturns - sideInvested);
    const netProfit = Math.round(returns - totalInvested);

    return {
      handEval,
      bonusEval,
      activeSpots,
      returns,
      totalInvested,
      mainInvested,
      sideInvested,
      mainNet,
      sideNet,
      netProfit,
      notes,
      summaryText,
    };
  };

  const revealLirCommunityIndex = (commIdx, onComplete) => {
    setLirDealing(true);
    scheduleLir(() => {
      const nextBoard = lirCommunityCardsRef.current.map((c, idx) =>
        idx === commIdx ? { ...c, hidden: false } : c
      );
      lirCommunityCardsRef.current = nextBoard;
      setLirCommunityCards(nextBoard);
      scheduleLir(() => onComplete(nextBoard), 260);
    }, 260);
  };

  const resolveLirSoloShowdown = (pCards, commCardsRevealed, baseBet, bonus3Bet, spot1Active, spot2Active) => {
    const ev = evaluateLirHandOutcome({
      pCards,
      commCards: commCardsRevealed,
      baseBet,
      bonus3Bet,
      spot1Active,
      spot2Active,
      isUnfairMode: isUnfair,
      isRiggedMode: isRigged,
    });
    const startBal = lirStartBankrollRef.current ?? bankroll;
    const newBal = Math.max(0, Math.round(startBal + ev.netProfit));
    updateSessionStats(ev.netProfit, newBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta: ev.mainNet,
      sideNetDelta: ev.sideNet,
      gameKey: 'letitride',
    });
    setLirResultBanner({
      type: ev.netProfit > 0 ? 'win' : ev.netProfit < 0 ? 'loss' : 'push',
      netProfit: ev.netProfit,
      text: ev.summaryText,
      handName: ev.handEval?.handName || '',
      notes: ev.notes,
    });
    setLirDealing(false);
    setLirStage('showdown');
  };

  const finishLirMpRound = (finalPlayersMap, commCardsRevealed) => {
    const roundResultsList = activeBettors.map((p) => {
      const pData = finalPlayersMap[p.id];
      if (!pData) {
        return {
          playerId: p.id,
          playerName: p.name,
          totalBet: 0,
          totalPayout: 0,
          mainPlaced: 0,
          mainReturns: 0,
          mainNet: 0,
          sidePlaced: 0,
          sideReturns: 0,
          sideNet: 0,
          netProfit: 0,
          summaryText: '0',
        };
      }
      const ev = evaluateLirHandOutcome({
        pCards: pData.cards,
        commCards: commCardsRevealed,
        baseBet: pData.bets.base || 0,
        bonus3Bet: pData.bets.bonus3 || 0,
        spot1Active: pData.spot1Active,
        spot2Active: pData.spot2Active,
        isUnfairMode: isUnfair,
        isRiggedMode: isRigged,
      });
      return {
        playerId: p.id,
        playerName: p.name,
        totalBet: ev.totalInvested,
        totalPayout: ev.returns,
        mainPlaced: ev.mainInvested,
        mainReturns: ev.mainNet + ev.mainInvested,
        mainNet: ev.mainNet,
        sidePlaced: ev.sideInvested,
        sideReturns: ev.sideNet + ev.sideInvested,
        sideNet: ev.sideNet,
        netProfit: ev.netProfit,
        summaryText: ev.summaryText,
      };
    });

    const tableNet = Math.round(roundResultsList.reduce((s, r) => s + r.netProfit, 0));
    const tableMainNet = Math.round(roundResultsList.reduce((s, r) => s + (r.mainNet || 0), 0));
    const tableSideNet = Math.round(roundResultsList.reduce((s, r) => s + (r.sideNet || 0), 0));
    const playerBreakdownNotes = roundResultsList.map(
      (r) => `${r.playerName}: ${r.summaryText} (${r.netProfit >= 0 ? `+${money(r.netProfit)}` : `-${money(Math.abs(r.netProfit))}`})`
    );

    setSessions((prev) => {
      const updated = prev.map((s) => {
        if (s.id === activeSessionId && s.mode === 'friends') {
          let dealerNetHouseChange = 0;
          const updatedPlayers = (s.players || []).map((p) => {
            const res = roundResultsList.find((r) => r.playerId === p.id);
            if (res) {
              const newBal = Math.max(0, Math.round(p.bankroll + res.netProfit));
              dealerNetHouseChange -= res.netProfit;
              const pHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
              return {
                ...p,
                bankroll: newBal,
                roundsPlayed: (p.roundsPlayed || 0) + 1,
                biggestWin: Math.max(p.biggestWin || 0, res.netProfit > 0 ? res.netProfit : 0),
                biggestLoss: Math.max(p.biggestLoss || 0, res.netProfit < 0 ? Math.abs(res.netProfit) : 0),
                peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                gameStats: addGameStatDelta(p.gameStats, 'letitride', res.mainNet || 0, res.sideNet || 0, 1),
                chipHistory: [...pHist, newBal].slice(-200),
                status: newBal <= 0 ? 'completed' : p.status || 'active',
              };
            }
            return p;
          });

          let finalPlayers = updatedPlayers;
          if (s.dealerIsHouse !== false && s.assignedDealer && s.assignedDealer.toLowerCase() !== 'system' && s.assignedDealer.toLowerCase() !== 'house') {
            finalPlayers = updatedPlayers.map((p) => {
              if (p.name === s.assignedDealer) {
                const newBal = Math.max(0, Math.round(p.bankroll + dealerNetHouseChange));
                const dHist = normalizeChipHistory(p.chipHistory, p.initialBankroll || 1000, p.bankroll, 200);
                return {
                  ...p,
                  bankroll: newBal,
                  roundsPlayed: (p.roundsPlayed || 0) + 1,
                  biggestWin: Math.max(p.biggestWin || 0, dealerNetHouseChange > 0 ? dealerNetHouseChange : 0),
                  biggestLoss: Math.max(p.biggestLoss || 0, dealerNetHouseChange < 0 ? Math.abs(dealerNetHouseChange) : 0),
                  peakBankroll: Math.max(p.peakBankroll || p.initialBankroll || 1000, newBal),
                  gameStats: addGameStatDelta(p.gameStats, 'letitride', -tableMainNet, -tableSideNet, 1),
                  chipHistory: [...dHist, newBal].slice(-200),
                };
              }
              return p;
            });
          }

          const totalGroupChips = finalPlayers.reduce((sum, p) => sum + (p.bankroll || 0), 0);
          const sessHist = normalizeChipHistory(s.chipHistory, s.initialBankroll || totalGroupChips, s.bankroll || totalGroupChips, 400);

          return {
            ...s,
            players: finalPlayers,
            roundsPlayed: (s.roundsPlayed || 0) + 1,
            gameStats: addGameStatDelta(s.gameStats, 'letitride', tableMainNet, tableSideNet, 1),
            chipHistory: [...sessHist, totalGroupChips].slice(-400),
            lastPlayed: Date.now(),
          };
        }
        return s;
      });
      persistCasinoSessions(updated, activeSessionId);
      return updated;
    });

    setLirResultBanner({
      type: tableNet > 0 ? 'win' : tableNet < 0 ? 'loss' : 'push',
      netProfit: tableNet,
      text: 'Table Showdown',
      handName: '',
      notes: playerBreakdownNotes,
    });
    setLirDealing(false);
    setLirStage('showdown');
    scheduleLir(() => {
      setMpRoundResults(roundResultsList);
      setMpStage('results');
    }, 1000);
  };

  const advanceLirMpAfterDecision1 = (updatedPlayersMap) => {
    if (mpCurrentBetIndex + 1 < activeBettors.length) {
      const nextIdx = mpCurrentBetIndex + 1;
      const nextPlayer = activeBettors[nextIdx];
      const restored = nextPlayer
        ? getRestorableLirBets(lirLastBetsByPlayer[nextPlayer.id], nextPlayer.bankroll)
        : { bets: { base: 0, bonus3: 0 }, texts: { base: '0', bonus3: '0' } };
      setMpCurrentBetIndex(nextIdx);
      setLirBets(restored.bets);
      setLirInputTexts(restored.texts);
      setLirSpot1Active(true);
      setLirSpot2Active(true);
      setLirPlayerCards([]);
      setLirCardsRevealed(false);
      setLirError('');
      setLirStage('betting');
      return;
    }

    setMpStage('action');
    setLirPlayerCards([]);
    setLirCardsRevealed(false);
    const decision2Queue = activeBettors.map((p) => p.id);

    revealLirCommunityIndex(0, () => {
      const firstId = decision2Queue[0];
      const firstData = updatedPlayersMap[firstId];
      setLirMpQueue(decision2Queue);
      setLirMpQueueIdx(0);
      setLirBets({ ...firstData.bets });
      setLirInputTexts({
        base: String(firstData.bets.base || 0),
        bonus3: String(firstData.bets.bonus3 || 0),
      });
      setLirSpot1Active(firstData.spot1Active);
      setLirSpot2Active(true);
      setLirPlayerCards(firstData.cards.map((c) => ({ ...c, hidden: true })));
      setLirCardsRevealed(false);
      setLirDealing(false);
      setLirStage('decision2');
    });
  };

  const advanceLirMpAfterDecision2 = (updatedPlayersMap) => {
    if (lirMpQueueIdx + 1 < lirMpQueue.length) {
      const nextIdx = lirMpQueueIdx + 1;
      const nextId = lirMpQueue[nextIdx];
      const nextData = updatedPlayersMap[nextId];
      setLirMpQueueIdx(nextIdx);
      setLirBets({ ...nextData.bets });
      setLirInputTexts({
        base: String(nextData.bets.base || 0),
        bonus3: String(nextData.bets.bonus3 || 0),
      });
      setLirSpot1Active(nextData.spot1Active);
      setLirSpot2Active(true);
      setLirPlayerCards(nextData.cards.map((c) => ({ ...c, hidden: true })));
      setLirCardsRevealed(false);
      return;
    }

    setLirPlayerCards([]);
    setLirCardsRevealed(false);
    revealLirCommunityIndex(1, (revealedBoard) => {
      finishLirMpRound(updatedPlayersMap, revealedBoard);
    });
  };

  const handleDealLir = () => {
    if (lirDealing || lirStage !== 'betting') return;
    const lowChip = currentLirTier.chips[0];
    const rawBase = parseBetInput(lirInputTexts.base) || lirBets.base || 0;
    const rawBonus3 = parseBetInput(lirInputTexts.bonus3) || lirBets.bonus3 || 0;

    const normBase = rawBase > 0
      ? adjustBetToConstraints(rawBase, {
          minBet: currentLirTier.minBet,
          maxBet: currentLirTier.maxBet,
          step: lowChip,
          maxBankroll: Math.floor(bankroll / 3),
        })
      : 0;
    const normBonus3 = rawBonus3 > 0
      ? adjustBetToConstraints(rawBonus3, {
          minBet: lowChip,
          maxBet: currentLirTier.maxBet,
          step: lowChip,
          maxBankroll: Math.max(0, bankroll - normBase * 3),
        })
      : 0;

    const effectiveBets = { base: normBase, bonus3: normBonus3 };
    if (normBase !== lirBets.base || normBonus3 !== lirBets.bonus3) {
      setLirBets(effectiveBets);
      setLirInputTexts({ base: money(normBase), bonus3: money(normBonus3) });
    }

    if (normBase <= 0) {
      setLirError(`Place at least ${money(currentLirTier.minBet)} per spot (${money((currentLirTier.minBet * 3))} total across 3 spots) to deal.`);
      return;
    }
    if (normBase * 3 + normBonus3 > bankroll) {
      setLirError('Insufficient bankroll for 3 equal spots + 3 Card Bonus wagers.');
      return;
    }

    clearLirTimeouts();
    setLirDealing(true);
    setLirResultBanner(null);
    setLirError('');
    setLirSpot1Active(true);
    setLirSpot2Active(true);
    lirStartBankrollRef.current = bankroll;

    if (isMultiplayer && currentMpBettor) {
      const pid = currentMpBettor.id;
      setLirLastBetsByPlayer((prev) => ({ ...prev, [pid]: { ...effectiveBets } }));
      const isFirstMpPlayer = Object.keys(lirMpPlayersRef.current).length === 0;
      if (isFirstMpPlayer) {
        lirDeckRef.current = create1DeckShoe();
        lirMpPlayersRef.current = {};
        const c1 = { ...drawUniqueLirCard(lirDeckRef.current), hidden: true };
        const c2 = { ...drawUniqueLirCard(lirDeckRef.current, [c1]), hidden: true };
        lirCommunityCardsRef.current = [c1, c2];
        setLirCommunityCards([]);
      }

      const roundDeck = lirDeckRef.current.length >= 6 ? [...lirDeckRef.current] : create1DeckShoe();
      const p1 = drawUniqueLirCard(roundDeck);
      const p2 = drawUniqueLirCard(roundDeck, [p1]);
      const p3 = drawUniqueLirCard(roundDeck, [p1, p2]);
      lirDeckRef.current = roundDeck;

      const playerEntry = {
        bets: { ...effectiveBets },
        cards: [p1, p2, p3],
        spot1Active: true,
        spot2Active: true,
      };
      const nextMap = { ...lirMpPlayersRef.current, [pid]: playerEntry };
      lirMpPlayersRef.current = nextMap;
      setLirMpPlayers(nextMap);
      setLirPlayerCards([]);
      setLirCardsRevealed(false);

      if (isFirstMpPlayer) {
        const commHidden = lirCommunityCardsRef.current;
        scheduleLir(() => setLirPlayerCards([{ ...p1, hidden: true }]), 150);
        scheduleLir(() => setLirPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }]), 300);
        scheduleLir(() => setLirPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }, { ...p3, hidden: true }]), 450);
        scheduleLir(() => setLirCommunityCards([commHidden[0]]), 600);
        scheduleLir(() => {
          setLirCommunityCards(commHidden);
          setLirDealing(false);
          setLirStage('decision1');
        }, 750);
      } else {
        scheduleLir(() => setLirPlayerCards([{ ...p1, hidden: true }]), 150);
        scheduleLir(() => setLirPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }]), 300);
        scheduleLir(() => {
          setLirPlayerCards([{ ...p1, hidden: true }, { ...p2, hidden: true }, { ...p3, hidden: true }]);
          setLirDealing(false);
          setLirStage('decision1');
        }, 450);
      }
      return;
    }

    // SOLO DEAL
    setLirLastBets({ ...effectiveBets });
    setLirCardsRevealed(true);
    lirMpPlayersRef.current = {};
    lirCommunityCardsRef.current = [];

    const deck = create1DeckShoe();
    const p1 = drawUniqueLirCard(deck);
    const p2 = drawUniqueLirCard(deck, [p1]);
    const p3 = drawUniqueLirCard(deck, [p1, p2]);
    const c1 = { ...drawUniqueLirCard(deck, [p1, p2, p3]), hidden: true };
    const c2 = { ...drawUniqueLirCard(deck, [p1, p2, p3, c1]), hidden: true };

    lirDeckRef.current = deck;
    lirCommunityCardsRef.current = [c1, c2];
    setLirPlayerCards([]);
    setLirCommunityCards([]);

    scheduleLir(() => setLirPlayerCards([p1]), 150);
    scheduleLir(() => setLirPlayerCards([p1, p2]), 300);
    scheduleLir(() => setLirPlayerCards([p1, p2, p3]), 450);
    scheduleLir(() => setLirCommunityCards([c1]), 600);
    scheduleLir(() => {
      setLirCommunityCards([c1, c2]);
      setLirDealing(false);
      setLirStage('decision1');
    }, 750);
  };

  const handleShowLirCards = () => {
    if (!isMultiplayer || lirDealing) return;
    const pid = currentMpBettor?.id;
    const playerCards = pid && lirMpPlayersRef.current[pid]?.cards
      ? lirMpPlayersRef.current[pid].cards
      : lirPlayerCards.map((c) => ({ ...c, hidden: false }));
    setLirPlayerCards(playerCards.map((c) => ({ ...c, hidden: false })));
    setLirCardsRevealed(true);
  };

  const handleLirPullBack = () => {
    if (lirDealing || (lirStage !== 'decision1' && lirStage !== 'decision2')) return;
    if (isMultiplayer && !lirCardsRevealed) return;
    setLirError('');

    if (lirStage === 'decision1') {
      setLirSpot1Active(false);
      if (isMultiplayer && currentMpBettor) {
        const pid = currentMpBettor.id;
        const updatedMap = {
          ...lirMpPlayersRef.current,
          [pid]: {
            ...lirMpPlayersRef.current[pid],
            spot1Active: false,
          },
        };
        lirMpPlayersRef.current = updatedMap;
        setLirMpPlayers(updatedMap);
        advanceLirMpAfterDecision1(updatedMap);
        return;
      }
      revealLirCommunityIndex(0, () => {
        setLirDealing(false);
        setLirStage('decision2');
      });
    } else {
      setLirSpot2Active(false);
      if (isMultiplayer && currentMpBettor) {
        const pid = currentMpBettor.id;
        const updatedMap = {
          ...lirMpPlayersRef.current,
          [pid]: {
            ...lirMpPlayersRef.current[pid],
            spot2Active: false,
          },
        };
        lirMpPlayersRef.current = updatedMap;
        setLirMpPlayers(updatedMap);
        advanceLirMpAfterDecision2(updatedMap);
        return;
      }
      revealLirCommunityIndex(1, (revealedBoard) => {
        resolveLirSoloShowdown(lirPlayerCards, revealedBoard, lirBets.base, lirBets.bonus3, lirSpot1Active, false);
      });
    }
  };

  const handleLirLetItRide = () => {
    if (lirDealing || (lirStage !== 'decision1' && lirStage !== 'decision2')) return;
    if (isMultiplayer && !lirCardsRevealed) return;
    setLirError('');

    if (lirStage === 'decision1') {
      if (isMultiplayer && currentMpBettor) {
        const pid = currentMpBettor.id;
        const updatedMap = {
          ...lirMpPlayersRef.current,
          [pid]: {
            ...lirMpPlayersRef.current[pid],
            spot1Active: true,
          },
        };
        lirMpPlayersRef.current = updatedMap;
        setLirMpPlayers(updatedMap);
        advanceLirMpAfterDecision1(updatedMap);
        return;
      }
      revealLirCommunityIndex(0, () => {
        setLirDealing(false);
        setLirStage('decision2');
      });
    } else {
      if (isMultiplayer && currentMpBettor) {
        const pid = currentMpBettor.id;
        const updatedMap = {
          ...lirMpPlayersRef.current,
          [pid]: {
            ...lirMpPlayersRef.current[pid],
            spot2Active: true,
          },
        };
        lirMpPlayersRef.current = updatedMap;
        setLirMpPlayers(updatedMap);
        advanceLirMpAfterDecision2(updatedMap);
        return;
      }
      revealLirCommunityIndex(1, (revealedBoard) => {
        resolveLirSoloShowdown(lirPlayerCards, revealedBoard, lirBets.base, lirBets.bonus3, lirSpot1Active, lirSpot2Active);
      });
    }
  };

  const handleNextLirHand = () => {
    if (lirDealing) return;
    clearLirTimeouts();
    lirDeckRef.current = [];
    lirCommunityCardsRef.current = [];
    lirMpPlayersRef.current = {};
    setLirStage('betting');
    setLirResultBanner(null);
    setLirPlayerCards([]);
    setLirCommunityCards([]);
    setLirSpot1Active(true);
    setLirSpot2Active(true);
    setLirMpPlayers({});
    setLirMpQueue([]);
    setLirMpQueueIdx(0);
    setLirCardsRevealed(true);
    setLirError('');
    const restored = getRestorableLirBets(lirLastBets, bankroll);
    setLirBets(restored.bets);
    setLirInputTexts(restored.texts);
  };

  // ==========================================
  // SIC BO STATE & HANDLERS (3-DICE TABLE GAME)
  // ==========================================
  const [sicboBets, setSicboBets] = useState(/** @type {any[]} */ ([]));
  const [sicboLastBets, setSicboLastBets] = useState(/** @type {any[]} */ ([]));
  const [sicboSelectedChip, setSicboSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentSicboTier.chips[0]));
  const [sicboInputTexts, setSicboInputTexts] = useState(/** @type {Record<string, string>} */ ({}));
  const [sicboRolling, setSicboRolling] = useState(false);
  const [sicboDice, setSicboDice] = useState(/** @type {[number, number, number]} */ ([2, 4, 5]));
  const [sicboSettledDice, setSicboSettledDice] = useState(/** @type {[number, number, number] | null} */ (null));
  const [sicboHistory, setSicboHistory] = useState(/** @type {any[]} */ ([]));
  const [sicboResultBanner, setSicboResultBanner] = useState(/** @type {any} */ (null));
  const [mpPendingSicboResults, setMpPendingSicboResults] = useState(/** @type {any} */ (null));
  const [sicboError, setSicboError] = useState('');
  const sicboTimeoutsRef = useRef(/** @type {number[]} */ ([]));
  const sicboIntervalRef = useRef(/** @type {number | null} */ (null));

  const clearSicboTimeouts = () => {
    sicboTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    sicboTimeoutsRef.current = [];
    if (sicboIntervalRef.current !== null) {
      window.clearInterval(sicboIntervalRef.current);
      sicboIntervalRef.current = null;
    }
  };

  useEffect(() => {
    setSicboBets([]);
    setSicboLastBets([]);
    setSicboInputTexts({});
    setSicboSelectedChip(currentSicboTier.chips[0]);
    setSicboError('');
  }, [sicboTierId]);

  const getSicboBetKey = (type, nums) => `${type}:${Array.isArray(nums) ? nums.join('-') : ''}`;

  const syncSicboInputsFromBets = (bets) => {
    const nextMap = {};
    bets.forEach((b) => {
      nextMap[b.key] = String(b.wager || 0);
    });
    setSicboInputTexts(nextMap);
  };

  const handlePlaceSicboBet = (type, nums, label) => {
    if (sicboRolling) return;
    setSicboError('');
    const key = getSicboBetKey(type, nums);
    const betVal = sicboSelectedChip;

    if (betVal === 'clear') {
      setSicboBets((prev) => prev.filter((b) => b.key !== key));
      setSicboInputTexts((prev) => ({ ...prev, [key]: '0' }));
      return;
    }

    const maxBet = currentSicboTier.maxBet;
    const existingBet = sicboBets.find((b) => b.key === key);
    const currentWager = existingBet ? existingBet.wager : 0;
    const otherTotal = sicboBets.reduce((s, b) => s + b.wager, 0) - currentWager;
    const maxAvail = Math.max(0, bankroll - otherTotal);

    if (betVal === 'max') {
      const targetMax = adjustBetToConstraints(Math.min(maxBet, maxAvail), {
        minBet: currentSicboTier.chips[0],
        maxBet,
        step: currentSicboTier.chips[0],
        maxBankroll: maxAvail,
      });
      if (targetMax <= 0) {
        setSicboError('Insufficient bankroll for this bet.');
        return;
      }
      setSicboBets((prev) => {
        const idx = prev.findIndex((b) => b.key === key);
        if (idx >= 0) {
          return prev.map((b, i) => (i === idx ? { ...b, wager: targetMax } : b));
        }
        return [...prev, { key, type, nums, label, wager: targetMax }];
      });
      setSicboInputTexts((prev) => ({ ...prev, [key]: money(targetMax) }));
      return;
    }

    if (currentWager + betVal > maxBet) {
      setSicboError(`Max bet per spot at this tier is ${money(maxBet)}.`);
      return;
    }

    const currentTotal = sicboBets.reduce((s, b) => s + b.wager, 0);
    if (currentTotal + betVal > bankroll) {
      setSicboError('Total wagers cannot exceed your bankroll.');
      return;
    }

    const nextWager = currentWager + betVal;
    setSicboBets((prev) => {
      const idx = prev.findIndex((b) => b.key === key);
      if (idx >= 0) {
        return prev.map((b, i) => (i === idx ? { ...b, wager: nextWager } : b));
      }
      return [...prev, { key, type, nums, label, wager: nextWager }];
    });
    setSicboInputTexts((prev) => ({ ...prev, [key]: money(nextWager) }));
  };

  const handleDirectSicboBetChange = (bet, text) => {
    if (sicboRolling) return;
    setSicboError('');
    setSicboInputTexts((prev) => ({ ...prev, [bet.key]: text }));
    const parsed = parseBetInput(text);
    const otherTotal = sicboBets.reduce((s, b) => s + b.wager, 0) - bet.wager;
    const clamped = Math.min(currentSicboTier.maxBet, Math.max(0, Math.min(parsed, Math.max(0, bankroll - otherTotal))));
    setSicboBets((prev) => {
      const idx = prev.findIndex((b) => b.key === bet.key);
      if (clamped <= 0) {
        return idx >= 0 ? prev.filter((_, i) => i !== idx) : prev;
      }
      if (idx >= 0) {
        return prev.map((b, i) => (i === idx ? { ...b, wager: clamped } : b));
      }
      return [...prev, { ...bet, wager: clamped }];
    });
  };

  const handleDirectSicboBetBlur = (bet) => {
    if (sicboRolling) return;
    const existing = sicboBets.find((b) => b.key === bet.key);
    const raw = parseBetInput(sicboInputTexts[bet.key] ?? (existing ? existing.wager : 0));
    const otherTotal = sicboBets.reduce((s, b) => s + b.wager, 0) - (existing ? existing.wager : 0);
    const adjusted = adjustBetToConstraints(raw, {
      minBet: currentSicboTier.chips[0],
      maxBet: currentSicboTier.maxBet,
      step: currentSicboTier.chips[0],
      maxBankroll: Math.max(0, bankroll - otherTotal),
    });
    setSicboBets((prev) => {
      const idx = prev.findIndex((b) => b.key === bet.key);
      if (adjusted <= 0) {
        return idx >= 0 ? prev.filter((_, i) => i !== idx) : prev;
      }
      if (idx >= 0) {
        return prev.map((b, i) => (i === idx ? { ...b, wager: adjusted } : b));
      }
      return [...prev, { ...bet, wager: adjusted }];
    });
    setSicboInputTexts((prev) => ({ ...prev, [bet.key]: money(adjusted) }));
  };

  const normalizeSicboBetsBeforeRoll = () => {
    const step = currentSicboTier.chips[0];
    let rem = bankroll;
    const normalized = [];
    const nextTexts = {};
    sicboBets.forEach((b) => {
      const adjusted = adjustBetToConstraints(b.wager, {
        minBet: step,
        maxBet: currentSicboTier.maxBet,
        step,
        maxBankroll: rem,
      });
      if (adjusted > 0) {
        normalized.push({ ...b, wager: adjusted });
        nextTexts[b.key] = String(adjusted);
        rem = Math.max(0, rem - adjusted);
      }
    });
    setSicboBets(normalized);
    setSicboInputTexts(nextTexts);
    return normalized;
  };

  const handleClearSicboBets = () => {
    if (sicboRolling) return;
    setSicboError('');
    setSicboBets([]);
    setSicboInputTexts({});
  };

  const handleRebetSicbo = () => {
    if (sicboRolling) return;
    setSicboError('');
    const totalLast = sicboLastBets.reduce((s, b) => s + b.wager, 0);
    if (totalLast <= 0) return;
    if (totalLast > bankroll) {
      setSicboError('Insufficient bankroll for Same Bet.');
      return;
    }
    const cloned = JSON.parse(JSON.stringify(sicboLastBets));
    setSicboBets(cloned);
    syncSicboInputsFromBets(cloned);
  };

  const handleRollSicbo = () => {
    if (sicboRolling) return;
    setSicboError('');

    if (isMultiplayer) {
      if (mpStage === 'wager') {
        const normalizedBets = normalizeSicboBetsBeforeRoll();
        const totalWager = normalizedBets.reduce((s, b) => s + b.wager, 0);
        if (totalWager < currentSicboTier.minBet) {
          setSicboError(`Minimum total wager for this table tier is ${money(currentSicboTier.minBet)}.`);
          return;
        }
        if (totalWager > bankroll) {
          setSicboError('Total wagers exceed bankroll.');
          return;
        }

        const currentBettor = currentMpBettor;
        setMpWagersPerPlayer((prev) => ({
          ...prev,
          [currentBettor.id]: [...normalizedBets],
        }));

        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId) {
              const updatedPlayers = (s.players || []).map((p) =>
                p.id === currentBettor.id ? { ...p, bankroll: Math.round(p.bankroll - totalWager) } : p
              );
              return { ...s, players: updatedPlayers };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });

        if (mpCurrentBetIndex < activeBettors.length - 1) {
          setMpCurrentBetIndex((prev) => prev + 1);
          setSicboBets([]);
          setSicboInputTexts({});
          return;
        }

        setMpStage('reveal');
        setSicboBets([]);
        setSicboInputTexts({});
        return;
      }

      if (mpStage === 'reveal') {
        clearSicboTimeouts();
        setSicboRolling(true);
        setSicboSettledDice(null);
        setSicboResultBanner(null);
        setMpPendingSicboResults(null);

        const finalDice = /** @type {[number, number, number]} */ ([
          Math.floor(Math.random() * 6) + 1,
          Math.floor(Math.random() * 6) + 1,
          Math.floor(Math.random() * 6) + 1,
        ]);

        sicboIntervalRef.current = window.setInterval(() => {
          setSicboDice([
            Math.floor(Math.random() * 6) + 1,
            Math.floor(Math.random() * 6) + 1,
            Math.floor(Math.random() * 6) + 1,
          ]);
        }, 60);

        const tId = window.setTimeout(() => {
          if (sicboIntervalRef.current !== null) {
            window.clearInterval(sicboIntervalRef.current);
            sicboIntervalRef.current = null;
          }
          setSicboDice(finalDice);
          setSicboSettledDice(finalDice);
          setSicboRolling(false);
          const sum = finalDice[0] + finalDice[1] + finalDice[2];
          const isTriple = finalDice[0] === finalDice[1] && finalDice[1] === finalDice[2];
          setSicboHistory((prev) => [{ dice: finalDice, sum, isTriple }, ...prev].slice(0, 18));

          const roundResultsList = activeBettors.map((p) => {
            const pBets = mpWagersPerPlayer[p.id] || [];
            const playerWagerTotal = pBets.reduce((s, b) => s + b.wager, 0);
            let totalPayout = 0;
            pBets.forEach((b) => {
              totalPayout += evaluateSicBoBetOutcome(b, finalDice, isUnfair, isRigged, isAdvantage).payoutReturn;
            });
            const netWin = Math.round(totalPayout - playerWagerTotal);
            return {
              playerId: p.id,
              playerName: p.name,
              totalBet: playerWagerTotal,
              totalPayout,
              mainPlaced: playerWagerTotal,
              mainReturns: totalPayout,
              mainNet: netWin,
              sidePlaced: 0,
              sideReturns: 0,
              sideNet: 0,
              netProfit: netWin,
              summaryText: netWin > 0 ? `+${money(netWin)}` : netWin < 0 ? `-${money(Math.abs(netWin))}` : '0',
            };
          });

          const totalTableNet = roundResultsList.reduce((s, r) => s + r.netProfit, 0);
          const isDbl = finalDice[0] === finalDice[1] || finalDice[1] === finalDice[2] || finalDice[0] === finalDice[2];
          const outcomeTag = isTriple
            ? `TRIPLE ${finalDice[0]}s!`
            : isRigged && isDbl
            ? `DOUBLE (Big/Small/Odd/Even Lose)`
            : sum <= 10
            ? 'SMALL'
            : 'BIG';
          setSicboResultBanner({
            type: totalTableNet > 0 ? 'win' : totalTableNet < 0 ? 'loss' : 'push',
            text: `Roll: ${finalDice.join('-')} (Total ${sum} · ${outcomeTag})`,
          });
          setMpPendingSicboResults(roundResultsList);
        }, 800);
        sicboTimeoutsRef.current.push(tId);
        return;
      }
      return;
    }

    const normalizedBets = normalizeSicboBetsBeforeRoll();
    const totalWager = normalizedBets.reduce((s, b) => s + b.wager, 0);
    if (totalWager < currentSicboTier.minBet) {
      setSicboError(`Minimum total wager for this table tier is ${money(currentSicboTier.minBet)}.`);
      return;
    }
    if (totalWager > bankroll) {
      setSicboError('Total wagers exceed bankroll.');
      return;
    }

    clearSicboTimeouts();
    setSicboRolling(true);
    setSicboSettledDice(null);
    setSicboResultBanner(null);
    setSicboLastBets(JSON.parse(JSON.stringify(normalizedBets)));

    const finalDice = /** @type {[number, number, number]} */ ([
      Math.floor(Math.random() * 6) + 1,
      Math.floor(Math.random() * 6) + 1,
      Math.floor(Math.random() * 6) + 1,
    ]);

    sicboIntervalRef.current = window.setInterval(() => {
      setSicboDice([
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
        Math.floor(Math.random() * 6) + 1,
      ]);
    }, 60);

    const tId = window.setTimeout(() => {
      if (sicboIntervalRef.current !== null) {
        window.clearInterval(sicboIntervalRef.current);
        sicboIntervalRef.current = null;
      }
      setSicboDice(finalDice);
      setSicboSettledDice(finalDice);
      setSicboRolling(false);

      const sum = finalDice[0] + finalDice[1] + finalDice[2];
      const isTriple = finalDice[0] === finalDice[1] && finalDice[1] === finalDice[2];
      setSicboHistory((prev) => [{ dice: finalDice, sum, isTriple }, ...prev].slice(0, 18));

      let totalPayout = 0;
      const winNotes = [];
      normalizedBets.forEach((b) => {
        const res = evaluateSicBoBetOutcome(b, finalDice, isUnfair, isRigged, isAdvantage);
        if (res.win) {
          totalPayout += res.payoutReturn;
          const profitAmt = Math.round(b.wager * res.mult);
          winNotes.push(`${b.label} (${res.mult}:1): +${money(profitAmt)}`);
        }
      });

      const netWin = Math.round(totalPayout - totalWager);
      const newBal = Math.round(bankroll + netWin);
      recordChallenge(recordSicBoRoll, {
        betCount: normalizedBets.length,
        wonTotals: normalizedBets
          .filter((b) => b.type === 'total' && evaluateSicBoBetOutcome(b, finalDice, isUnfair, isRigged, isAdvantage).win)
          .map((b) => b.nums[0]),
      });
      updateSessionStats(netWin, newBal, {
        checkBust: true,
        incrementRound: true,
        mainNetDelta: netWin,
        sideNetDelta: 0,
        gameKey: 'sicbo',
      });

      const isDbl = finalDice[0] === finalDice[1] || finalDice[1] === finalDice[2] || finalDice[0] === finalDice[2];
      const outcomeTag = isTriple
        ? `TRIPLE ${finalDice[0]}s (Big/Small/Odd/Even Lose)`
        : isRigged && isDbl
        ? `DOUBLE (Big/Small/Odd/Even Lose)`
        : `${sum <= 10 ? 'Small' : 'Big'} · ${sum % 2 === 0 ? 'Even' : 'Odd'}`;
      if (netWin > 0) {
        setSicboResultBanner({
          type: 'win',
          text: `Rolled ${finalDice.join('-')} (Total ${sum} · ${outcomeTag}) — Won +${money(netWin)}!`,
          notes: winNotes,
        });
      } else if (totalPayout > 0) {
        setSicboResultBanner({
          type: 'push',
          text: `Rolled ${finalDice.join('-')} (Total ${sum} · ${outcomeTag}) — Net ${netWin === 0 ? 'Even (0)' : `-${money(Math.abs(netWin))}`}`,
          notes: winNotes,
        });
      } else {
        setSicboResultBanner({
          type: 'loss',
          text: `Rolled ${finalDice.join('-')} (Total ${sum} · ${outcomeTag}) — No Hits (-${money(totalWager)})`,
          notes: [],
        });
      }
    }, 800);
    sicboTimeoutsRef.current.push(tId);
  };

  // ==========================================
  // KENO STATE & HANDLERS (1–80 CASINO DRAW)
  // ==========================================
  const [kenoSelectedSpots, setKenoSelectedSpots] = useState(/** @type {number[]} */ ([]));
  const [kenoWager, setKenoWager] = useState(currentKenoTier.minBet);
  const [kenoWagerInput, setKenoWagerInput] = useState(String(currentKenoTier.minBet));
  const [kenoLastTicket, setKenoLastTicket] = useState(/** @type {{ spots: number[], wager: number } | null} */ (null));
  const [kenoDrawnNumbers, setKenoDrawnNumbers] = useState(/** @type {number[]} */ ([]));
  const [kenoRevealedCount, setKenoRevealedCount] = useState(0);
  const [kenoDrawing, setKenoDrawing] = useState(false);
  const [kenoResultBanner, setKenoResultBanner] = useState(/** @type {any} */ (null));
  const [kenoDrawHistory, setKenoDrawHistory] = useState(/** @type {any[]} */ ([]));
  // Session tally of keno outcomes, keyed "<spots>-<catches>", for the results table.
  const [kenoOutcomeTally, setKenoOutcomeTally] = useState(/** @type {Record<string, number>} */ ({}));
  const [kenoError, setKenoError] = useState('');
  const [mpPendingKenoResults, setMpPendingKenoResults] = useState(/** @type {any} */ (null));

  const [kenoRandomCountInput, setKenoRandomCountInput] = useState('10');
  const [kenoAutoplayMode, setKenoAutoplayMode] = useState(/** @type {'none' | 'fixed' | 'endless'} */ ('none'));
  const [kenoAutoplayRemaining, setKenoAutoplayRemaining] = useState(0);
  const [kenoAutoplayTotal, setKenoAutoplayTotal] = useState(0);
  const [kenoAutoplaySummary, setKenoAutoplaySummary] = useState(/** @type {any} */ (null));

  const kenoTimeoutsRef = useRef(/** @type {number[]} */ ([]));
  const kenoIntervalRef = useRef(/** @type {number | null} */ (null));
  const kenoBankrollRef = useRef(bankroll);
  const kenoUnfairRef = useRef(isUnfair);
  const kenoRiggedRef = useRef(isRigged);
  const kenoIsActiveGameRef = useRef(activeGame === 'keno');
  const kenoAutoplayModeRef = useRef(/** @type {'none' | 'fixed' | 'endless'} */ ('none'));
  const kenoAutoplayRemainingRef = useRef(0);
  const kenoAutoplayNRef = useRef(10);
  const kenoAutoplayUseRandomRef = useRef(true);
  const kenoLockedSpotsRef = useRef(/** @type {number[]} */ ([]));
  const kenoLockedWagerRef = useRef(currentKenoTier.minBet);
  const kenoAutoplayStatsRef = useRef({
    rounds: 0,
    wagered: 0,
    returned: 0,
    netProfit: 0,
    bestCatch: 0,
    bestPayout: 0,
  });

  kenoBankrollRef.current = bankroll;
  kenoUnfairRef.current = isUnfair;
  kenoRiggedRef.current = isRigged;
  kenoIsActiveGameRef.current = activeGame === 'keno';

  const clearKenoTimers = () => {
    kenoTimeoutsRef.current.forEach((id) => window.clearTimeout(id));
    kenoTimeoutsRef.current = [];
    if (kenoIntervalRef.current !== null) {
      window.clearInterval(kenoIntervalRef.current);
      kenoIntervalRef.current = null;
    }
  };

  useEffect(() => {
    clearKenoTimers();
    kenoAutoplayModeRef.current = 'none';
    setKenoAutoplayMode('none');
    setKenoAutoplayRemaining(0);
    setKenoAutoplayTotal(0);
    setKenoDrawing(false);
    const defaultW = bankroll >= currentKenoTier.minBet ? currentKenoTier.minBet : 0;
    setKenoWager(defaultW);
    setKenoWagerInput(String(defaultW));
    setKenoError('');
  }, [kenoTierId]);

  useEffect(() => {
    return () => clearKenoTimers();
  }, []);

  const getValidatedKenoN = (rawStr = kenoRandomCountInput) => {
    const parsed = parseInt(String(rawStr || '').replace(/[^0-9]/g, ''), 10);
    if (!Number.isFinite(parsed)) return 5;
    return Math.min(10, Math.max(1, parsed));
  };

  const handleKenoRandomCountChange = (val) => {
    if (kenoDrawing || kenoAutoplayMode !== 'none') return;
    const digits = String(val || '').replace(/[^0-9]/g, '').slice(0, 2);
    if (digits === '') {
      setKenoRandomCountInput('');
      return;
    }
    const clamped = Math.min(10, Math.max(1, parseInt(digits, 10) || 1));
    setKenoRandomCountInput(String(clamped));
  };

  const handleKenoRandomCountBlur = () => {
    setKenoRandomCountInput(String(getValidatedKenoN(kenoRandomCountInput)));
  };

  const handleToggleKenoSpot = (num) => {
    if (kenoDrawing || kenoAutoplayMode !== 'none') return;
    setKenoError('');
    setKenoAutoplaySummary(null);
    setKenoSelectedSpots((prev) => {
      if (prev.includes(num)) {
        return prev.filter((n) => n !== num);
      }
      if (prev.length >= 10) {
        setKenoError('Maximum 10 spots allowed per ticket.');
        return prev;
      }
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const handleQuickPickKeno = (count) => {
    if (kenoDrawing || kenoAutoplayMode !== 'none') return;
    setKenoError('');
    setKenoAutoplaySummary(null);
    setKenoSelectedSpots(pickRandomKenoNumbers(count, kenoMaxNumber));
  };

  const handleClearKenoSpots = () => {
    if (kenoDrawing || kenoAutoplayMode !== 'none') return;
    setKenoError('');
    setKenoSelectedSpots([]);
    setKenoDrawnNumbers([]);
    setKenoRevealedCount(0);
    setKenoResultBanner(null);
  };

  const handleAddKenoChip = (chipVal) => {
    if (kenoDrawing || kenoAutoplayMode !== 'none') return;
    setKenoError('');
    if (chipVal === 'clear') {
      setKenoWager(0);
      setKenoWagerInput('0');
      return;
    }
    if (chipVal === 'max') {
      const targetMax = adjustBetToConstraints(Math.min(currentKenoTier.maxBet, bankroll), {
        minBet: currentKenoTier.minBet,
        maxBet: currentKenoTier.maxBet,
        step: currentKenoTier.chips[0],
        maxBankroll: bankroll,
      });
      setKenoWager(targetMax);
      setKenoWagerInput(String(targetMax));
      return;
    }
    const next = Math.min(currentKenoTier.maxBet, Math.min(bankroll, kenoWager + chipVal));
    if (next === kenoWager && kenoWager + chipVal > currentKenoTier.maxBet) {
      setKenoError(`Maximum wager for ${currentKenoTier.name} is ${money(currentKenoTier.maxBet)}.`);
      return;
    }
    if (next === kenoWager && kenoWager + chipVal > bankroll) {
      setKenoError('Wager cannot exceed your bankroll.');
      return;
    }
    setKenoWager(next);
    setKenoWagerInput(String(next));
  };

  const handleKenoWagerInputChange = (txt) => {
    if (kenoDrawing || kenoAutoplayMode !== 'none') return;
    setKenoError('');
    setKenoWagerInput(txt);
    const parsed = parseBetInput(txt);
    const clamped = Math.min(currentKenoTier.maxBet, Math.max(0, Math.min(parsed, bankroll)));
    setKenoWager(clamped);
  };

  const handleKenoWagerInputBlur = () => {
    if (kenoDrawing || kenoAutoplayMode !== 'none') return;
    const raw = parseBetInput(kenoWagerInput);
    const adjusted = raw <= 0
      ? 0
      : adjustBetToConstraints(raw, {
          minBet: currentKenoTier.minBet,
          maxBet: currentKenoTier.maxBet,
          step: currentKenoTier.chips[0],
          maxBankroll: bankroll,
        });
    setKenoWager(adjusted);
    setKenoWagerInput(String(adjusted));
  };

  const normalizeKenoWagerBeforePlay = () => {
    const raw = parseBetInput(kenoWagerInput);
    const adjusted = adjustBetToConstraints(raw, {
      minBet: currentKenoTier.minBet,
      maxBet: currentKenoTier.maxBet,
      step: currentKenoTier.chips[0],
      maxBankroll: bankroll,
    });
    setKenoWager(adjusted);
    setKenoWagerInput(String(adjusted));
    return adjusted;
  };

  const handleRebetKeno = () => {
    if (kenoDrawing || kenoAutoplayMode !== 'none' || !kenoLastTicket) return;
    setKenoError('');
    const targetWager = Math.min(currentKenoTier.maxBet, kenoLastTicket.wager);
    if (targetWager < currentKenoTier.minBet || targetWager > bankroll) {
      setKenoError('Insufficient bankroll for Same Bet.');
      return;
    }
    setKenoSelectedSpots([...kenoLastTicket.spots]);
    setKenoWager(targetWager);
    setKenoWagerInput(String(targetWager));
  };

  const runAnimatedKenoRound = (spots, wager, isAutoplayStep = false) => {
    clearKenoTimers();
    const sortedSpots = [...spots].sort((a, b) => a - b);
    const targetDrawCount = kenoRiggedRef.current ? 18 : 20;
    const drawn20 = draw20KenoNumbers(targetDrawCount, kenoMaxNumber);

    setKenoSelectedSpots(sortedSpots);
    setKenoLastTicket({ spots: sortedSpots, wager });
    setKenoDrawnNumbers(drawn20);
    setKenoRevealedCount(0);
    setKenoDrawing(true);
    setKenoResultBanner(null);
    setKenoError('');

    let revealed = 0;
    const ballStepMs = isAutoplayStep ? 24 : 36;

    kenoIntervalRef.current = window.setInterval(() => {
      revealed += 1;
      setKenoRevealedCount(revealed);

      if (revealed >= targetDrawCount) {
        if (kenoIntervalRef.current !== null) {
          window.clearInterval(kenoIntervalRef.current);
          kenoIntervalRef.current = null;
        }

        const spotSet = new Set(sortedSpots);
        const catches = drawn20.filter((n) => spotSet.has(n)).length;
        const outcome = evaluateKenoOutcome(sortedSpots.length, catches, wager, kenoUnfairRef.current);
        const liveBal = kenoBankrollRef.current;
        const newBal = Math.max(0, Math.round(liveBal + outcome.netProfit));
        kenoBankrollRef.current = newBal;

        setKenoDrawing(false);
        recordChallenge(recordKenoTicket, {
          caught: sortedSpots.filter((n) => drawn20.includes(n)),
          isWin: outcome.isWin,
          spots: sortedSpots.length,
        });
        updateSessionStats(outcome.netProfit, newBal, {
          checkBust: true,
          incrementRound: true,
          mainNetDelta: outcome.netProfit,
          sideNetDelta: 0,
          gameKey: 'keno',
        });

        setKenoDrawHistory((prev) => [
          {
            spots: sortedSpots,
            drawn: drawn20,
            catches,
            mult: outcome.mult,
            wager,
            netProfit: outcome.netProfit,
          },
          ...prev,
        ].slice(0, 15));
        setKenoOutcomeTally((prev) => {
          const key = `${sortedSpots.length}-${catches}`;
          return { ...prev, [key]: (prev[key] || 0) + 1 };
        });

        const bannerType = outcome.netProfit > 0 ? 'win' : outcome.payoutReturn > 0 ? 'push' : 'loss';
        const bannerText = outcome.isWin
          ? `${catches} of ${sortedSpots.length} Catches (${outcome.mult} for 1) — Returned ${money(outcome.payoutReturn)} (${outcome.netProfit > 0 ? `+${money(outcome.netProfit)}` : outcome.netProfit === 0 ? 'Push' : `-${money(Math.abs(outcome.netProfit))}`})!`
          : `${catches} of ${sortedSpots.length} Catches — No Win (-${money(wager)})`;

        setKenoResultBanner({
          type: bannerType,
          catches,
          spotsCount: sortedSpots.length,
          mult: outcome.mult,
          payoutReturn: outcome.payoutReturn,
          wager,
          netProfit: outcome.netProfit,
          text: bannerText,
        });

        const mode = kenoAutoplayModeRef.current;
        if (mode === 'fixed' || mode === 'endless') {
          const stats = kenoAutoplayStatsRef.current;
          stats.rounds += 1;
          stats.wagered += wager;
          stats.returned += outcome.payoutReturn;
          stats.netProfit += outcome.netProfit;
          stats.bestCatch = Math.max(stats.bestCatch, catches);
          stats.bestPayout = Math.max(stats.bestPayout, outcome.payoutReturn);

          if (mode === 'fixed') {
            kenoAutoplayRemainingRef.current = Math.max(0, kenoAutoplayRemainingRef.current - 1);
            setKenoAutoplayRemaining(kenoAutoplayRemainingRef.current);

            if (kenoAutoplayRemainingRef.current <= 0 || newBal < wager || !kenoIsActiveGameRef.current) {
              kenoAutoplayModeRef.current = 'none';
              setKenoAutoplayMode('none');
              setKenoAutoplaySummary({
                ...stats,
                stoppedReason: kenoAutoplayRemainingRef.current <= 0 ? 'Completed' : 'Stopped (Insufficient bankroll)',
              });
              return;
            }
          } else if (newBal < wager || !kenoIsActiveGameRef.current) {
            kenoAutoplayModeRef.current = 'none';
            setKenoAutoplayMode('none');
            setKenoAutoplaySummary({
              ...stats,
              stoppedReason: 'Stopped (Insufficient bankroll)',
            });
            return;
          }

          const nextDelayId = window.setTimeout(() => {
            if (kenoAutoplayModeRef.current === 'none' || !kenoIsActiveGameRef.current) return;
            const nextSpots = kenoAutoplayUseRandomRef.current
              ? pickRandomKenoNumbers(kenoAutoplayNRef.current, kenoMaxNumber)
              : [...kenoLockedSpotsRef.current];
            runAnimatedKenoRound(nextSpots, kenoLockedWagerRef.current, true);
          }, 260);
          kenoTimeoutsRef.current.push(nextDelayId);
        }
      }
    }, ballStepMs);
  };

  const handleStartKenoDraw = () => {
    if (kenoDrawing || kenoAutoplayModeRef.current !== 'none') return;
    setKenoError('');
    setKenoAutoplaySummary(null);

    if (isMultiplayer) {
      if (mpStage === 'wager') {
        if (kenoSelectedSpots.length < 1 || kenoSelectedSpots.length > 10) {
          setKenoError('Pick 1 to 10 spots on the board first.');
          return;
        }
        const wager = normalizeKenoWagerBeforePlay();
        if (wager < currentKenoTier.minBet) {
          setKenoError(`Minimum wager for ${currentKenoTier.name} is ${money(currentKenoTier.minBet)}.`);
          return;
        }
        if (wager > bankroll) {
          setKenoError('Wager exceeds bankroll.');
          return;
        }

        const currentBettor = currentMpBettor;
        const ticket = { spots: [...kenoSelectedSpots].sort((a, b) => a - b), wager };
        setMpWagersPerPlayer((prev) => ({
          ...prev,
          [currentBettor.id]: ticket,
        }));

        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId) {
              const updatedPlayers = (s.players || []).map((p) =>
                p.id === currentBettor.id ? { ...p, bankroll: Math.round(p.bankroll - wager) } : p
              );
              return { ...s, players: updatedPlayers };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });

        if (mpCurrentBetIndex < activeBettors.length - 1) {
          setMpCurrentBetIndex((prev) => prev + 1);
          setKenoSelectedSpots([]);
          return;
        }

        setMpStage('reveal');
        setKenoSelectedSpots([]);
        return;
      }

      if (mpStage === 'reveal') {
        clearKenoTimers();
        setKenoDrawing(true);
        setKenoDrawnNumbers([]);
        setKenoRevealedCount(0);
        setKenoResultBanner(null);
        setMpPendingKenoResults(null);

        const targetDrawCount = isRigged ? 18 : 20;
        const drawn20 = draw20KenoNumbers(targetDrawCount, kenoMaxNumber);
        setKenoDrawnNumbers(drawn20);
        let revealed = 0;
        kenoIntervalRef.current = window.setInterval(() => {
          revealed += 1;
          setKenoRevealedCount(revealed);
          if (revealed >= targetDrawCount) {
            if (kenoIntervalRef.current !== null) {
              window.clearInterval(kenoIntervalRef.current);
              kenoIntervalRef.current = null;
            }
            setKenoDrawing(false);
            const drawnSet = new Set(drawn20);
            const roundResultsList = activeBettors.map((p) => {
              const ticket = mpWagersPerPlayer[p.id];
              const pSpots = ticket?.spots || [];
              const pWager = ticket?.wager || 0;
              const catches = pSpots.filter((n) => drawnSet.has(n)).length;
              const outcome = evaluateKenoOutcome(pSpots.length, catches, pWager, isUnfair);
              return {
                playerId: p.id,
                playerName: p.name,
                totalBet: pWager,
                totalPayout: outcome.payoutReturn,
                mainPlaced: pWager,
                mainReturns: outcome.payoutReturn,
                mainNet: outcome.netProfit,
                sidePlaced: 0,
                sideReturns: 0,
                sideNet: 0,
                netProfit: outcome.netProfit,
                summaryText: `${catches}/${pSpots.length} Catches${outcome.mult > 0 ? ` (${outcome.mult}x)` : ''}`,
              };
            });
            const totalTableNet = roundResultsList.reduce((s, r) => s + r.netProfit, 0);
            setKenoResultBanner({
              type: totalTableNet > 0 ? 'win' : totalTableNet < 0 ? 'loss' : 'push',
              text: `${targetDrawCount} Keno Numbers Drawn — Table Net: ${totalTableNet > 0 ? `+${money(totalTableNet)}` : money(totalTableNet)}`,
            });
            setMpPendingKenoResults(roundResultsList);
          }
        }, 36);
      }
      return;
    }

    if (kenoSelectedSpots.length < 1 || kenoSelectedSpots.length > 10) {
      setKenoError('Pick 1 to 10 spots on the board (or click Quick Pick 5 / 10).');
      return;
    }
    const wager = normalizeKenoWagerBeforePlay();
    if (wager < currentKenoTier.minBet) {
      setKenoError(`Minimum wager for ${currentKenoTier.name} is ${money(currentKenoTier.minBet)}.`);
      return;
    }
    if (wager > bankroll) {
      setKenoError('Wager exceeds bankroll.');
      return;
    }
    runAnimatedKenoRound(kenoSelectedSpots, wager, false);
  };

  const handleStartFixedKenoAutoplay = (roundCount) => {
    if (isMultiplayer || kenoDrawing || kenoAutoplayModeRef.current !== 'none') return;
    setKenoError('');
    const wager = normalizeKenoWagerBeforePlay();
    if (wager < currentKenoTier.minBet) {
      setKenoError(`Minimum wager for ${currentKenoTier.name} is ${money(currentKenoTier.minBet)}.`);
      return;
    }
    if (wager > bankroll) {
      setKenoError('Insufficient bankroll for wager.');
      return;
    }
    const nSpots = getValidatedKenoN(kenoRandomCountInput);
    setKenoRandomCountInput(String(nSpots));
    setKenoAutoplaySummary(null);

    kenoAutoplayModeRef.current = 'fixed';
    kenoAutoplayRemainingRef.current = roundCount;
    kenoAutoplayNRef.current = nSpots;
    kenoAutoplayUseRandomRef.current = true;
    kenoLockedWagerRef.current = wager;
    kenoAutoplayStatsRef.current = {
      rounds: 0,
      wagered: 0,
      returned: 0,
      netProfit: 0,
      bestCatch: 0,
      bestPayout: 0,
    };

    setKenoAutoplayMode('fixed');
    setKenoAutoplayRemaining(roundCount);
    setKenoAutoplayTotal(roundCount);

    const firstSpots = pickRandomKenoNumbers(nSpots, kenoMaxNumber);
    runAnimatedKenoRound(firstSpots, wager, true);
  };

  const handleToggleContinuousKenoAutoplay = () => {
    if (isMultiplayer) return;
    if (kenoAutoplayModeRef.current === 'endless') {
      kenoAutoplayModeRef.current = 'none';
      setKenoAutoplayMode('none');
      if (!kenoDrawing) {
        clearKenoTimers();
        if (kenoAutoplayStatsRef.current.rounds > 0) {
          setKenoAutoplaySummary({
            ...kenoAutoplayStatsRef.current,
            stoppedReason: 'Stopped by player',
          });
        }
      }
      return;
    }

    if (kenoDrawing || kenoAutoplayModeRef.current !== 'none') return;
    setKenoError('');
    const wager = normalizeKenoWagerBeforePlay();
    if (wager < currentKenoTier.minBet) {
      setKenoError(`Minimum wager for ${currentKenoTier.name} is ${money(currentKenoTier.minBet)}.`);
      return;
    }
    if (wager > bankroll) {
      setKenoError('Insufficient bankroll for wager.');
      return;
    }

    const nSpots = getValidatedKenoN(kenoRandomCountInput);
    setKenoRandomCountInput(String(nSpots));
    // Autoplay always draws a fresh set of exactly N random spots.
    const useRandomEachRound = true;
    const baseSpots = pickRandomKenoNumbers(nSpots, kenoMaxNumber);
    setKenoAutoplaySummary(null);

    kenoAutoplayModeRef.current = 'endless';
    kenoAutoplayRemainingRef.current = 0;
    kenoAutoplayNRef.current = nSpots;
    kenoAutoplayUseRandomRef.current = useRandomEachRound;
    kenoLockedSpotsRef.current = baseSpots;
    kenoLockedWagerRef.current = wager;
    kenoAutoplayStatsRef.current = {
      rounds: 0,
      wagered: 0,
      returned: 0,
      netProfit: 0,
      bestCatch: 0,
      bestPayout: 0,
    };

    setKenoAutoplayMode('endless');
    setKenoAutoplayRemaining(0);
    setKenoAutoplayTotal(0);

    runAnimatedKenoRound(baseSpots, wager, true);
  };

  const handleSkipKenoAutoplay = () => {
    if (kenoAutoplayModeRef.current !== 'fixed') return;
    clearKenoTimers();
    const remaining = kenoAutoplayRemainingRef.current;
    const wager = kenoLockedWagerRef.current;
    const nSpots = kenoAutoplayNRef.current;
    let runningBal = kenoBankrollRef.current;
    const batchRounds = [];
    const newHistEntries = [];
    let lastVisual = /** @type {any} */ (null);
    let stoppedReason = 'Completed (Skipped Animation)';

    const targetDrawCount = kenoRiggedRef.current ? 18 : 20;

    for (let i = 0; i < remaining; i++) {
      if (runningBal < wager) {
        stoppedReason = 'Stopped early (Insufficient bankroll)';
        break;
      }
      const spots = pickRandomKenoNumbers(nSpots, kenoMaxNumber);
      const drawn20 = draw20KenoNumbers(targetDrawCount, kenoMaxNumber);
      const spotSet = new Set(spots);
      const catches = drawn20.filter((n) => spotSet.has(n)).length;
      const outcome = evaluateKenoOutcome(spots.length, catches, wager, kenoUnfairRef.current);
      runningBal = Math.max(0, Math.round(runningBal + outcome.netProfit));

      batchRounds.push({ netProfit: outcome.netProfit, newBankroll: runningBal });
      newHistEntries.push({
        spots,
        drawn: drawn20,
        catches,
        mult: outcome.mult,
        wager,
        netProfit: outcome.netProfit,
      });

      const stats = kenoAutoplayStatsRef.current;
      stats.rounds += 1;
      stats.wagered += wager;
      stats.returned += outcome.payoutReturn;
      stats.netProfit += outcome.netProfit;
      stats.bestCatch = Math.max(stats.bestCatch, catches);
      stats.bestPayout = Math.max(stats.bestPayout, outcome.payoutReturn);

      lastVisual = { spots, drawn20, catches, outcome };
    }

    kenoAutoplayModeRef.current = 'none';
    kenoAutoplayRemainingRef.current = 0;
    setKenoAutoplayMode('none');
    setKenoAutoplayRemaining(0);
    setKenoDrawing(false);

    if (batchRounds.length > 0 && lastVisual) {
      kenoBankrollRef.current = runningBal;
      recordBatchKenoRounds(batchRounds);
      setKenoDrawHistory((prev) => [...newHistEntries.slice().reverse(), ...prev].slice(0, 15));
      setKenoOutcomeTally((prev) => {
        const next = { ...prev };
        newHistEntries.forEach((h) => {
          const key = `${h.spots.length}-${h.catches}`;
          next[key] = (next[key] || 0) + 1;
        });
        return next;
      });
      setKenoSelectedSpots(lastVisual.spots);
      setKenoDrawnNumbers(lastVisual.drawn20);
      setKenoRevealedCount(targetDrawCount);
      setKenoLastTicket({ spots: lastVisual.spots, wager });
      const bannerType = lastVisual.outcome.netProfit > 0 ? 'win' : lastVisual.outcome.payoutReturn > 0 ? 'push' : 'loss';
      setKenoResultBanner({
        type: bannerType,
        catches: lastVisual.catches,
        spotsCount: lastVisual.spots.length,
        mult: lastVisual.outcome.mult,
        payoutReturn: lastVisual.outcome.payoutReturn,
        wager,
        netProfit: lastVisual.outcome.netProfit,
        text: `Final Round: ${lastVisual.catches} of ${lastVisual.spots.length} Catches — ${lastVisual.outcome.netProfit >= 0 ? `+${money(lastVisual.outcome.netProfit)}` : `-${money(Math.abs(lastVisual.outcome.netProfit))}`}`,
      });
    }

    setKenoAutoplaySummary({
      ...kenoAutoplayStatsRef.current,
      stoppedReason,
    });
  };

  // ==========================================
  // BLACKJACK STATE & SHOE WITH CUT CARD
  // ==========================================
  const bjCutCardRef = useRef(isAdvantage ? 0 : getBjCutCard(isUnfair));
  const makeBjShoe = () =>
    isSpanish21
      ? createSpanish21Shoe(houseRulesMode === 'unfair' ? 8 : 6, isAdvantage)
      : isAdvantage ? create4DeckShoe() : isUnfair ? create8DeckShoe() : create6DeckShoe();
  const bjShoeRef = useRef(makeBjShoe());
  const [bjShoeCount, setBjShoeCount] = useState(bjShoeRef.current.length);
  const [bjRunningCount, setBjRunningCount] = useState(0);
  const [activeSideBetTypes, setActiveSideBetTypes] = useState(() => ['pairs', 'twentyOne', 'buster']);
  const [bjSelectedChip, setBjSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentBjTier.chips[0]));

  const drawBjCard = (hidden = false) => {
    if (bjShoeRef.current.length <= bjCutCardRef.current) {
      bjShoeRef.current = makeBjShoe();
      bjCutCardRef.current = isAdvantage ? 0 : getBjCutCard(isUnfair);
      setBjRunningCount(0);
    }
    const c = bjShoeRef.current.pop();
    setBjShoeCount(bjShoeRef.current.length);
    return { ...c, hidden };
  };

  const [wagers, setWagers] = useState([0, 0]);
  const [wagerInputTexts, setWagerInputTexts] = useState(['0', '0']);
  const [lastWagers, setLastWagers] = useState([0, 0]);

  const [sideWagers, setSideWagers] = useState([
    { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
  ]);
  const [bjSideInputTexts, setBjSideInputTexts] = useState([
    { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
    { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
  ]);
  const [lastSideWagers, setLastSideWagers] = useState([
    { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
  ]);

  const [gamePhase, setGamePhase] = useState('betting');
  const [dealerCards, setDealerCards] = useState(/** @type {any[]} */ ([]));
  const [dealError, setDealError] = useState('');

  useEffect(() => {
    if (gamePhase === 'betting') {
      bjShoeRef.current = makeBjShoe();
      bjCutCardRef.current = isAdvantage ? 0 : getBjCutCard(isUnfair);
      setBjShoeCount(bjShoeRef.current.length);
      setBjRunningCount(0);
    }
  }, [isUnfair, isAdvantage, activeGame]);

  const [slots, setSlots] = useState(/** @type {any[]} */ ([
    { slotIndex: 0, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
    { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
  ]));

  // Live Hi-Lo running count: every card counts once, when it becomes visible.
  const bjCountedIdsRef = useRef(new Set());
  useEffect(() => {
    if (!isAdvantage) return;
    const visible = [
      ...dealerCards,
      ...slots.flatMap((slot) => (slot.hands || []).flatMap((h) => h.cards || [])),
    ];
    let delta = 0;
    visible.forEach((c) => {
      if (!c || c.hidden || bjCountedIdsRef.current.has(c.id)) return;
      bjCountedIdsRef.current.add(c.id);
      delta += getHiLoCardValue(c);
    });
    if (delta !== 0) setBjRunningCount((prev) => prev + delta);
  }, [dealerCards, slots, isAdvantage]);

  // True count = running count divided by the decks still in the shoe.
  // Spanish 21 shoe decks hold 48 cards, so the true count must divide by 48.
  const bjDecksRemaining = Math.max(0.5, Math.round((bjShoeCount / (isSpanish21 ? 48 : 52)) * 4) / 4);
  const bjTrueCount = bjRunningCount / bjDecksRemaining;

  const [activeSlotIdx, setActiveSlotIdx] = useState(0);
  const [activeHandIdx, setActiveHandIdx] = useState(0);
  const [resultBanner, setResultBanner] = useState(/** @type {any} */ (null));
  const [isActionPending, setIsActionPending] = useState(false);
  const [rescuePrompt, setRescuePrompt] = useState(/** @type {any} */ (null));
  const roundStartBankrollRef = useRef(0);

  useEffect(() => {
    if (isSpanish21) {
      setActiveSideBetTypes(['matchDealer']);
    } else if (isFreeBet) {
      setActiveSideBetTypes(['potOfGold', 'triLux']);
    } else {
      // Only the standard blackjack side bets: the game-specific ones belong to
      // Spanish 21 (Match the Dealer) and Free Bet (Pot of Gold, TriLux).
      const standard = BJ_SIDE_BET_DEFINITIONS.filter((s) => !['matchDealer', 'potOfGold', 'triLux'].includes(s.id));
      const shuffle = [...standard].sort(() => 0.5 - Math.random());
      const count = Math.random() > 0.5 ? 3 : 2;
      setActiveSideBetTypes(shuffle.slice(0, count).map((s) => s.id));
    }

    setBjSelectedChip(currentBjTier.chips[0]);
    setWagers([0, 0]);
    setWagerInputTexts(['0', '0']);
    setSideWagers([
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    ]);
    setBjSideInputTexts([
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
    ]);
    setLastWagers([0, 0]);
    setLastSideWagers([
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    ]);
    if (isFreeBet) {
      setSideWagers((prev) => prev.map((sw) => ({ ...sw, potOfGold: 0, triLux: 0 })));
      setBjSideInputTexts((prev) => prev.map((st) => ({ ...st, potOfGold: '0', triLux: '0' })));
      setLastSideWagers((prev) => prev.map((sw) => ({ ...sw, potOfGold: 0, triLux: 0 })));
    }
    if (isSpanish21) {
      setSideWagers((prev) => prev.map((sw) => ({ ...sw, matchDealer: 0 })));
      setBjSideInputTexts((prev) => prev.map((st) => ({ ...st, matchDealer: '0' })));
      setLastSideWagers((prev) => prev.map((sw) => ({ ...sw, matchDealer: 0 })));
    }
    setDealError('');
  }, [bjTierId, isFreeBet, isSpanish21]);

  // ==========================================
  // ROULETTE STATE
  // ==========================================
  const [rouletteBets, setRouletteBets] = useState(/** @type {any[]} */ ([]));
  // Challenge runs start on the single-zero wheel and may switch wheels freely.
  const [rouletteWheel, setRouletteWheel] = useState(/** @type {'single'|'double'|'triple'} */ ('single'));
  const rouletteWheelNumbers =
    rouletteWheel === 'triple' ? TRIPLE_ZERO_ROULETTE_NUMBERS : rouletteWheel === 'double' ? AMERICAN_ROULETTE_NUMBERS : ROULETTE_NUMBERS;
  // The felt, the wheel and the straight-up payout all follow the same variant.
  const rouletteVariant = isAdvantage
    ? 'single'
    : challengeMode
    ? rouletteWheel
    : isRigged
    ? 'triple'
    : isUnfair
    ? 'double'
    : 'single';
  const activeRouletteWheelNumbers = isAdvantage ? NO_ZERO_ROULETTE_NUMBERS : rouletteWheelNumbers;
  const changeRouletteWheel = (wheel) => {
    if (rouletteSpinning) return;
    setRouletteWheel(wheel);
    // Pockets change, so the wheel starts aligned again and stale wagers are cleared.
    setWheelAngle(0);
    setWinningNumber(null);
    setRouletteResultBanner(null);
    setRouletteBets([]);
    setRouletteInputTexts({});
    setRouletteError('');
  };
  const ROULETTE_SPIN_SETTLE_MS = 3600;
  const [lastRouletteBets, setLastRouletteBets] = useState(/** @type {any[]} */ ([]));
  const [rouletteSelectedChip, setRouletteSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentRouletteTier.chips[0]));
  const [rouletteInputTexts, setRouletteInputTexts] = useState(/** @type {Record<string, string>} */ ({}));
  const [rouletteSpinning, setRouletteSpinning] = useState(false);
  const [winningNumber, setWinningNumber] = useState(/** @type {string | number | null} */ (null));
  const [wheelAngle, setWheelAngle] = useState(0);
  const [rouletteResultBanner, setRouletteResultBanner] = useState(/** @type {any} */ (null));
  const [mpPendingRouletteResults, setMpPendingRouletteResults] = useState(/** @type {any} */ (null));
  const [rouletteHistory, setRouletteHistory] = useState(/** @type {any[]} */ ([]));
  const [rouletteError, setRouletteError] = useState('');

  useEffect(() => {
    setRouletteBets([]);
    setLastRouletteBets([]);
    setRouletteInputTexts({});
    setRouletteSelectedChip(currentRouletteTier.chips[0]);
    setRouletteError('');
  }, [rouletteTierId]);

  // ==========================================
  // BACCARAT STATE & 14-16 CARD CUT SHOE
  // ==========================================
  const baccaratShoeRef = useRef(create8DeckShoe());
  // Baccarat cut card threshold: strictly between 14 and 16 cards!
  const baccaratCutCardRef = useRef(Math.floor(Math.random() * (16 - 14 + 1)) + 14);
  const [baccaratShoeCount, setBaccaratShoeCount] = useState(baccaratShoeRef.current.length);
  const [baccaratSelectedChip, setBaccaratSelectedChip] = useState(/** @type {number | 'clear' | 'max'} */ (currentBaccaratTier.chips[0]));

  const drawBaccaratCard = () => {
    if (baccaratShoeRef.current.length <= baccaratCutCardRef.current) {
      baccaratShoeRef.current = create8DeckShoe();
      baccaratCutCardRef.current = Math.floor(Math.random() * (16 - 14 + 1)) + 14;
    }
    const c = baccaratShoeRef.current.pop();
    setBaccaratShoeCount(baccaratShoeRef.current.length);
    return c;
  };

  useEffect(() => {
    setBaccaratSelectedChip(currentBaccaratTier.chips[0]);
    setBaccaratMainBets({ player: 0, banker: 0, tie: 0 });
    setBaccaratSideBets(createEmptyBaccaratSideBets());
    setBaccaratInputTexts(createEmptyBaccaratInputTexts());
    setBaccaratSideResults({});
    setBaccaratError('');
  }, [baccaratTierId]);

  const [baccaratMainBets, setBaccaratMainBets] = useState({ player: 0, banker: 0, tie: 0 });
  const [baccaratLastMainBets, setBaccaratLastMainBets] = useState({ player: 0, banker: 0, tie: 0 });
  const [baccaratSideBets, setBaccaratSideBets] = useState(() => createEmptyBaccaratSideBets());
  const [baccaratLastSideBets, setBaccaratLastSideBets] = useState(() => createEmptyBaccaratSideBets());

  // Direct typed inputs with support for 'k' and 'm'
  const [baccaratInputTexts, setBaccaratInputTexts] = useState(() => createEmptyBaccaratInputTexts());

  // Side bet individual profit/loss outcomes keyed by side bet key
  const [baccaratSideResults, setBaccaratSideResults] = useState(/** @type {Record<string, any>} */ ({}));

  const [baccaratDealing, setBaccaratDealing] = useState(false);
  const [baccaratHandState, setBaccaratHandState] = useState(/** @type {any} */ (null));
  const [baccaratDealingStageText, setBaccaratDealingStageText] = useState('');
  const [baccaratResultBanner, setBaccaratResultBanner] = useState(/** @type {any} */ (null));
  const [baccaratRoadmap, setBaccaratRoadmap] = useState(/** @type {any[]} */ ([]));
  const [baccaratError, setBaccaratError] = useState('');

  // ==========================================
  // BLACKJACK HANDLERS
  // ==========================================
  // Spanish 21's Match the Dealer is capped at the size of the main wager.
  const getBjSideBetLimit = (type, slotIdx) =>
    type === 'matchDealer' ? Math.max(0, wagers[slotIdx] || 0) : getBjSideBetMax(type, currentBjTier);

  const getBjSideSum = (sw) =>
    Object.values(sw || {}).reduce((sum, v) => sum + (typeof v === 'number' ? v : 0), 0);

  const handleWagerInputChange = (slotIdx, rawVal) => {
    if (gamePhase !== 'betting') return;
    const parsed = parseBetInput(rawVal);
    const sideSum = getBjSideSum(sideWagers[slotIdx]);
    const maxAllowed = Math.min(currentBjTier.maxBet, Math.max(0, bankroll - sideSum));
    const clamped = Math.min(maxAllowed, Math.max(0, parsed));
    setWagerInputTexts((prev) => prev.map((txt, i) => (i === slotIdx ? rawVal : txt)));
    setWagers((prev) => prev.map((w, i) => (i === slotIdx ? clamped : w)));
    setDealError('');
  };

  const handleBjMainBlur = (slotIdx) => {
    if (gamePhase !== 'betting') return;
    const parsed = parseBetInput(wagerInputTexts[slotIdx]);
    const sideSum = getBjSideSum(sideWagers[slotIdx]);
    const adjusted = adjustBetToConstraints(parsed, {
      minBet: currentBjTier.minBet,
      maxBet: currentBjTier.maxBet,
      step: currentBjTier.chips[0],
      maxBankroll: Math.max(0, bankroll - sideSum),
    });
    setWagers((prev) => prev.map((w, i) => (i === slotIdx ? adjusted : w)));
    setWagerInputTexts((prev) => prev.map((txt, i) => (i === slotIdx ? (adjusted > 0 ? money(adjusted) : '0') : txt)));
    setDealError('');
  };

  const handleSideWagerChange = (slotIdx, type, val) => {
    if (gamePhase !== 'betting') return;
    const num = Math.max(0, parseBetInput(val));
    const sideMax = getBjSideBetLimit(type, slotIdx);
    const otherSideSum = getBjSideSum(sideWagers[slotIdx]) - (sideWagers[slotIdx]?.[type] || 0);
    const maxAllowed = Math.min(sideMax, Math.max(0, bankroll - (wagers[slotIdx] || 0) - otherSideSum));
    const clamped = Math.min(maxAllowed, num);
    setSideWagers((prev) =>
      prev.map((sw, i) => (i === slotIdx ? { ...sw, [type]: clamped } : sw))
    );
    setBjSideInputTexts((prev) =>
      prev.map((st, i) => (i === slotIdx ? { ...st, [type]: val } : st))
    );
    setDealError('');
  };

  const handleBjSideBlur = (slotIdx, type) => {
    if (gamePhase !== 'betting') return;
    const parsed = parseBetInput(bjSideInputTexts[slotIdx]?.[type]);
    const sideMax = getBjSideBetLimit(type, slotIdx);
    const otherSideSum = getBjSideSum(sideWagers[slotIdx]) - (sideWagers[slotIdx]?.[type] || 0);
    const adjusted = adjustBetToConstraints(parsed, {
      minBet: currentBjTier.chips[0],
      maxBet: sideMax,
      step: currentBjTier.chips[0],
      maxBankroll: Math.max(0, bankroll - (wagers[slotIdx] || 0) - otherSideSum),
    });
    setSideWagers((prev) =>
      prev.map((sw, i) => (i === slotIdx ? { ...sw, [type]: adjusted } : sw))
    );
    setBjSideInputTexts((prev) =>
      prev.map((st, i) => (i === slotIdx ? { ...st, [type]: adjusted > 0 ? money(adjusted) : '0' } : st))
    );
    setDealError('');
  };

  const handleClickBjMainSpot = (slotIdx) => {
    if (gamePhase !== 'betting') return;
    if (bjSelectedChip === 'clear') {
      setWagers((prev) => prev.map((w, i) => (i === slotIdx ? 0 : w)));
      setWagerInputTexts((prev) => prev.map((txt, i) => (i === slotIdx ? '0' : txt)));
      setDealError('');
      return;
    }
    if (bjSelectedChip === 'max') {
      handleMaxSlotWager(slotIdx);
      return;
    }
    handleAddChipToSlot(slotIdx, bjSelectedChip);
  };

  const handleClickBjSideSpot = (slotIdx, type) => {
    if (gamePhase !== 'betting') return;
    const sw0 = sideWagers[slotIdx] || { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
    const sideMax = getBjSideBetLimit(type, slotIdx);
    const otherSideSum = getBjSideSum(sw0) - (sw0[type] || 0);
    const maxAvail = Math.max(0, bankroll - (wagers[slotIdx] || 0) - otherSideSum);

    let nextVal = sw0[type] || 0;
    if (bjSelectedChip === 'clear') {
      nextVal = 0;
    } else if (bjSelectedChip === 'max') {
      nextVal = adjustBetToConstraints(Math.min(sideMax, maxAvail), {
        minBet: currentBjTier.chips[0],
        maxBet: sideMax,
        step: currentBjTier.chips[0],
        maxBankroll: maxAvail,
      });
    } else {
      nextVal = adjustBetToConstraints((sw0[type] || 0) + bjSelectedChip, {
        minBet: currentBjTier.chips[0],
        maxBet: sideMax,
        step: currentBjTier.chips[0],
        maxBankroll: maxAvail,
      });
    }

    setSideWagers((prev) =>
      prev.map((sw, i) => (i === slotIdx ? { ...sw, [type]: nextVal } : sw))
    );
    setBjSideInputTexts((prev) =>
      prev.map((st, i) => (i === slotIdx ? { ...st, [type]: nextVal > 0 ? money(nextVal) : '0' } : st))
    );
    setDealError('');
  };

  // Switch active game cleanly, refunding any partial bets if in multiplayer and resetting table state
  const handleSelectGame = (gameName) => {
    setShowTableGamesMenu(false);
    setShowOtherGamesMenu(false);
    if (activeGame === gameName) {
      setShowGameSelector(false);
      return;
    }

    if (isMultiplayer) {
      // Refund any pending wagers that were deducted from player bankrolls
      setSessions((prev) => {
        const updated = prev.map((s) => {
          if (s.id === activeSessionId) {
            const updatedPlayers = (s.players || []).map((p) => {
              let refundAmount = 0;
              const wData = mpWagersPerPlayer[p.id];
              if (wData) {
                if (typeof wData.totalBet === 'number') {
                  refundAmount += wData.totalBet;
                } else if (typeof wData.totalAllBets === 'number') {
                  refundAmount += wData.totalAllBets;
                } else if (Array.isArray(wData)) {
                  refundAmount += wData.reduce((sum, b) => sum + (b.wager || 0), 0);
                }
              }
              if (refundAmount > 0) {
                return { ...p, bankroll: p.bankroll + refundAmount };
              }
              return p;
            });
            return { ...s, players: updatedPlayers };
          }
          return s;
        });
        persistCasinoSessions(updated, activeSessionId);
        return updated;
      });

      setMpWagersPerPlayer({});
      setMpPlayerHands({});
      setMpCurrentBetIndex(0);
      setMpCurrentActionIndex(0);
      setMpStage('wager');
      setMpRoundResults([]);
      setMpRoundSummaryHeader('');
    }

    // Reset table states for all games so new game starts completely from the beginning
    setWagers([0, 0]);
    setWagerInputTexts(['0', '0']);
    setSideWagers([
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    ]);
    setBjSideInputTexts([
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
    ]);
    setSlots([
      { slotIndex: 0, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
      { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
    ]);
    setDealerCards([]);
    setGamePhase('betting');
    setBjSwitchPhase('betting');
    setResultBanner(null);
    setDealError('');

    clearUthTimeouts();
    clearTcpTimeouts();
    setRouletteBets([]);
    setRouletteInputTexts({});
    setWinningNumber(null);
    setRouletteResultBanner(null);
    setRouletteSpinning(false);
    setRouletteError('');

    setBaccaratMainBets({ player: 0, banker: 0, tie: 0 });
    setBaccaratSideBets(createEmptyBaccaratSideBets());
    setBaccaratInputTexts(createEmptyBaccaratInputTexts());
    setBaccaratHandState(null);
    setBaccaratResultBanner(null);
    setBaccaratSideResults({});
    setBaccaratDealing(false);
    setBaccaratError('');

    setCrapsBets({});
    setCrapsInputTexts({});
    setCrapsResultBanner(null);
    setCrapsRolling(false);
    setCrapsError('');
    setMpCrapsBettingMode('select_player');
    setMpCrapsEditingPlayerId(null);

    uthDeckRef.current = [];
    uthDealerCardsRef.current = [];
    uthCommunityCardsRef.current = [];
    uthMpPlayersRef.current = {};
    setUthDeck([]);
    setUthBets({ ante: 0, blind: 0, trips: 0, play: 0 });
    setUthInputTexts({ ante: '0', blind: '0', trips: '0' });
    setUthStage('betting');
    setUthPlayerCards([]);
    setUthDealerCards([]);
    setUthCommunityCards([]);
    setUthPlayerHandEval(null);
    setUthDealerHandEval(null);
    setUthDealerQualifies(false);
    setUthMpPlayers({});
    setUthMpQueue([]);
    setUthMpQueueIdx(0);
    setUthCardsRevealed(true);
    setUthResultBanner(null);
    setUthError('');
    setUthDealing(false);

    tcpDeckRef.current = [];
    tcpDealerCardsRef.current = [];
    tcpMpPlayersRef.current = {};
    setTcpBets({ ante: 0, pairPlus: 0, sixCard: 0, play: 0 });
    setTcpInputTexts({ ante: '0', pairPlus: '0', sixCard: '0' });
    setTcpStage('betting');
    setTcpPlayerCards([]);
    setTcpDealerCards([]);
    setTcpMpPlayers({});
    setTcpCardsRevealed(true);
    setTcpResultBanner(null);
    setTcpError('');
    setTcpDealing(false);

    clearVpTimeouts();
    vpDeckRef.current = [];
    vpDealtKeysRef.current = new Set();
    vpMpResultsRef.current = [];
    setVpStage('betting');
    setVpHand([]);
    setVpHeld([false, false, false, false, false]);
    setVpResultBanner(null);
    setVpError('');
    setVpDealing(false);

    clearPgTimeouts();
    pgDeckRef.current = [];
    pgDealerCardsRef.current = [];
    pgMpPlayersRef.current = {};
    setPgBets({ main: 0, aceHigh: 0, fortune: 0 });
    setPgInputTexts({ main: '0', aceHigh: '0', fortune: '0' });
    setPgStage('betting');
    setPgPlayerCards([]);
    setPgCardLocations(['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']);
    setPgDealerCards([]);
    setPgDealerHigh([]);
    setPgDealerLow([]);
    setPgDealerSplitShown(false);
    setPgDealerAutoPush(false);
    setPgMpPlayers({});
    setPgCardsRevealed(true);
    setPgResultBanner(null);
    setPgError('');
    setPgDealing(false);

    clearMsTimeouts();
    msDeckRef.current = [];
    msCommunityCardsRef.current = [];
    msMpPlayersRef.current = {};
    setMsBets({ ante: 0, bonus3: 0, street3: 0, street4: 0, street5: 0 });
    setMsInputTexts({ ante: '0', bonus3: '0' });
    setMsStage('betting');
    setMsPlayerCards([]);
    setMsCommunityCards([]);
    setMsMpPlayers({});
    setMsMpQueue([]);
    setMsMpQueueIdx(0);
    setMsCardsRevealed(true);
    setMsResultBanner(null);
    setMsError('');
    setMsDealing(false);

    clearSicboTimeouts();
    setSicboBets([]);
    setSicboInputTexts({});
    setSicboRolling(false);
    setSicboSettledDice(null);
    setSicboResultBanner(null);
    setMpPendingSicboResults(null);
    setSicboError('');

    clearKenoTimers();
    kenoAutoplayModeRef.current = 'none';
    setKenoAutoplayMode('none');
    setKenoAutoplayRemaining(0);
    setKenoAutoplayTotal(0);
    setKenoAutoplaySummary(null);
    setKenoDrawing(false);
    setKenoDrawnNumbers([]);
    setKenoRevealedCount(0);
    setKenoResultBanner(null);
    setMpPendingKenoResults(null);
    setKenoError('');

    clearLirTimeouts();
    lirDeckRef.current = [];
    lirCommunityCardsRef.current = [];
    lirMpPlayersRef.current = {};
    setLirBets({ base: 0, bonus3: 0 });
    setLirInputTexts({ base: '0', bonus3: '0' });
    setLirStage('betting');
    setLirPlayerCards([]);
    setLirCommunityCards([]);
    setLirSpot1Active(true);
    setLirSpot2Active(true);
    setLirMpPlayers({});
    setLirMpQueue([]);
    setLirMpQueueIdx(0);
    setLirCardsRevealed(true);
    setLirResultBanner(null);
    setLirError('');
    setLirDealing(false);

    // A challenge run never voids a live round: the wagers would be lost without counting.
    const roundInFlight =
      gamePhase === 'player_turn' ||
      rouletteSpinning ||
      baccaratDealing ||
      kenoDrawing ||
      crapsRolling ||
      sicboRolling ||
      warDealing ||
      vpDealing ||
      lirDealing ||
      uthDealing ||
      tcpDealing ||
      djDealing ||
      c4Dealing ||
      hcfDealing;
    if (challengeMode && activeGame !== gameName && roundInFlight) {
      flashChallengeNotice('Finish the current round before switching games.');
      return false;
    }

    setActiveGame(gameName);
    setShowGameSelector(false);
    return true;
  };

  const handleAddChipToSlot = (slotIdx, val) => {
    if (gamePhase !== 'betting') return;
    const current = wagers[slotIdx];
    const next = current + val;
    if (next > currentBjTier.maxBet) return;
    const totalCurrentBet = wagers.reduce((s, w) => s + w, 0) +
      sideWagers.reduce((s, sw) => s + getBjSideSum(sw), 0);
    if (totalCurrentBet + val > bankroll) return;
    setWagers((prev) => prev.map((w, i) => (i === slotIdx ? next : w)));
    setWagerInputTexts((prev) => prev.map((txt, i) => (i === slotIdx ? (next > 0 ? money(next) : '0') : txt)));
    setDealError('');
  };

  const handleMaxSlotWager = (slotIdx) => {
    if (gamePhase !== 'betting') return;
    const currentTotalBet = wagers.reduce((s, w) => s + w, 0) +
      sideWagers.reduce((s, sw) => s + getBjSideSum(sw), 0);
    const availableForSlot = Math.max(0, bankroll - (currentTotalBet - wagers[slotIdx]));
    const maxAllowed = adjustBetToConstraints(Math.min(currentBjTier.maxBet, availableForSlot), {
      minBet: currentBjTier.minBet,
      maxBet: currentBjTier.maxBet,
      step: currentBjTier.chips[0],
      maxBankroll: availableForSlot,
    });
    setWagers((prev) => prev.map((w, i) => (i === slotIdx ? maxAllowed : w)));
    setWagerInputTexts((prev) => prev.map((txt, i) => (i === slotIdx ? (maxAllowed > 0 ? money(maxAllowed) : '0') : txt)));
    setDealError('');
  };

  const handleClearSlot = (slotIdx) => {
    if (gamePhase !== 'betting') return;
    setWagers((prev) => prev.map((w, i) => (i === slotIdx ? 0 : w)));
    setWagerInputTexts((prev) => prev.map((txt, i) => (i === slotIdx ? '0' : txt)));
    setSideWagers((prev) => prev.map((sw, i) => (i === slotIdx ? { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 } : sw)));
    setBjSideInputTexts((prev) => prev.map((st, i) => (i === slotIdx ? { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' } : st)));
    setDealError('');
  };

  const handleClearAllWagers = () => {
    if (gamePhase !== 'betting') return;
    setWagers([0, 0]);
    setWagerInputTexts(['0', '0']);
    setSideWagers([
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    ]);
    setBjSideInputTexts([
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
    ]);
    setDealError('');
  };

  const handleRebet = () => {
    if (gamePhase !== 'betting') return;
    const totalLastMain = lastWagers[0] || 0;
    const sw0 = lastSideWagers[0] || { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
    const totalLastSide = getBjSideSum(sw0);
    const totalLast = totalLastMain + totalLastSide;
    if (totalLast <= 0 || totalLast > bankroll) return;
    setWagers([totalLastMain, 0]);
    setWagerInputTexts([totalLastMain > 0 ? money(totalLastMain) : '0', '0']);
    setSideWagers([
      { ...sw0 },
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    ]);
    setBjSideInputTexts([
      Object.fromEntries(Object.keys(sw0).map((k) => [k, (sw0[k] || 0) > 0 ? money(sw0[k]) : '0'])),
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
    ]);
    setDealError('');
  };

  const handleDoubleWagers = () => {
    if (gamePhase !== 'betting') return;
    const doubled0 = Math.min(currentBjTier.maxBet, (wagers[0] || 0) * 2);
    const sw0 = sideWagers[0] || { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
    const doubledSide0 = Object.fromEntries(
      Object.keys(sw0).map((k) => [
        k,
        Math.min(k === 'matchDealer' ? doubled0 : currentBjTier.maxBet, (sw0[k] || 0) * 2),
      ])
    );
    const total = doubled0 + getBjSideSum(doubledSide0);
    if (total > bankroll) return;
    setWagers([doubled0, 0]);
    setWagerInputTexts([doubled0 > 0 ? money(doubled0) : '0', '0']);
    setSideWagers([
      doubledSide0,
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    ]);
    setBjSideInputTexts([
      Object.fromEntries(Object.keys(doubledSide0).map((k) => [k, (doubledSide0[k] || 0) > 0 ? money(doubledSide0[k]) : '0'])),
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
    ]);
    setDealError('');
  };

  const isDealerNaturalBlackjack = (cards) =>
    Array.isArray(cards) &&
    cards.length === 2 &&
    calculateHandTotal(cards.map((c) => ({ ...c, hidden: false }))).total === 21;

  const settleMpDealerNaturalBlackjack = (handsMap, dCards) => {
    const revealedDealer = dCards.map((c) => ({ ...c, hidden: false }));
    setDealerCards(revealedDealer);
    setGamePhase('settled');

    const roundResultsList = activeBettors.map((p) => {
      const slot = handsMap[p.id]?.slot;
      if (!slot) {
        return {
          playerId: p.id,
          playerName: p.name,
          totalBet: 0,
          totalPayout: 0,
          mainPlaced: 0,
          mainReturns: 0,
          mainNet: 0,
          sidePlaced: 0,
          sideReturns: 0,
          sideNet: 0,
          netProfit: 0,
          summaryText: 'No bets',
        };
      }

      const mainPlaced = slot.originalBet;
      let mainReturns = 0;
      let sidePlaced = 0;
      let sideReturns = 0;

      Object.values(slot.sideWagers || {}).forEach((v) => { sidePlaced += v; });
      if (slot.sideResults?.pairs?.win) sideReturns += Math.round(slot.sideWagers.pairs * (slot.sideResults.pairs.multiplier + 1));
      if (slot.sideResults?.twentyOne?.win) sideReturns += Math.round(slot.sideWagers.twentyOne * (slot.sideResults.twentyOne.multiplier + 1));
      if (slot.sideResults?.sevens?.win) sideReturns += Math.round(slot.sideWagers.sevens * (slot.sideResults.sevens.multiplier + 1));
      if (slot.sideResults?.luckyLucky?.win) sideReturns += Math.round(slot.sideWagers.luckyLucky * (slot.sideResults.luckyLucky.multiplier + 1));
      if (slot.sideResults?.triLux?.win) sideReturns += Math.round(slot.sideWagers.triLux * (slot.sideResults.triLux.multiplier + 1));
      if (slot.sideWagers?.potOfGold > 0) {
        const pogTokens = (slot.hands || []).reduce((m, h) => Math.max(m, h.freeTokens || 0), 0);
        const pog = evaluatePotOfGold(pogTokens);
        if (pog.win) sideReturns += Math.round(slot.sideWagers.potOfGold * (pog.multiplier + 1));
      }

      const pHand = slot.hands[0];
      const pInfo = calculateHandTotal(pHand.cards);
      if (pHand.evenMoneyAccepted) {
        mainReturns = pHand.bet * 2;
        pHand.outcome = 'win';
        pHand.payout = pHand.bet * 2;
      } else if (pInfo.isBlackjack) {
        mainReturns = pHand.bet;
        pHand.outcome = 'push';
        pHand.payout = pHand.bet;
      } else {
        mainReturns = 0;
        pHand.outcome = 'loss';
        pHand.payout = 0;
      }
      pHand.isFinished = true;
      pHand.paidOut = true;

      const insPlaced = slot.insuranceBet || 0;
      const insReturns = insPlaced > 0 ? Math.round(insPlaced * 3) : 0;
      sidePlaced += insPlaced;
      sideReturns += insReturns;

      const totalPlaced = Math.round(mainPlaced + sidePlaced);
      const totalReturns = Math.round(mainReturns + sideReturns);
      const mainNet = Math.round(mainReturns - mainPlaced);
      const sideNet = Math.round(sideReturns - sidePlaced);
      const netProfit = Math.round(totalReturns - totalPlaced);

      return {
        playerId: p.id,
        playerName: p.name,
        totalBet: totalPlaced,
        totalPayout: totalReturns,
        mainPlaced,
        mainReturns,
        mainNet,
        sidePlaced,
        sideReturns,
        sideNet,
        netProfit,
        summaryText: netProfit > 0 ? `+${money(netProfit)}` : netProfit < 0 ? `-${money(Math.abs(netProfit))}` : '0',
      };
    });

    const player1Slot = handsMap[activeBettors[0]?.id]?.slot;
    if (player1Slot) {
      setSlots([player1Slot, { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] }]);
    }
    setMpRoundSummaryHeader('Dealer has Natural Blackjack! Main bets collected, side bets resolved.');
    updateMpRoundSettlement(roundResultsList);
  };

  const normalizeBjBetsBeforeDeal = () => {
    const step = currentBjTier.chips[0];
    const sw0 = sideWagers[0] || { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
    const normMain = adjustBetToConstraints(wagers[0] || 0, {
      minBet: currentBjTier.minBet,
      maxBet: currentBjTier.maxBet,
      step,
      maxBankroll: bankroll,
    });
    let remBankroll = Math.max(0, bankroll - normMain);
    const normSide = { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
    if (isFreeBet) {
      normSide.potOfGold = 0;
      normSide.triLux = 0;
    }
    if (isSpanish21) {
      // Seed Match the Dealer into the normalized map so an existing wager is
      // re-charged and carried into the next round instead of being dropped.
      normSide.matchDealer = 0;
    }
    Object.keys(normSide).forEach((k) => {
      const val = adjustBetToConstraints(sw0[k] || 0, {
        minBet: step,
        maxBet: k === 'matchDealer' ? Math.max(0, normMain) : currentBjTier.maxBet,
        step,
        maxBankroll: remBankroll,
      });
      normSide[k] = val;
      remBankroll = Math.max(0, remBankroll - val);
    });
    setWagers([normMain, 0]);
    setWagerInputTexts([normMain > 0 ? money(normMain) : '0', '0']);
    setSideWagers([normSide, { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }]);
    // Mirror every wagered side bet into its input text, otherwise Free Bet's
    // Pot of Gold / TriLux show 0 while still being charged and paid.
    const textFor = (v) => (v > 0 ? money(v) : '0');
    setBjSideInputTexts([
      Object.fromEntries(Object.keys(normSide).map((k) => [k, textFor(normSide[k] || 0)])),
      { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
    ]);
    return { mainW: normMain, sideW0: normSide };
  };

  const handleDeal = () => {
    if (gamePhase !== 'betting') return;

    const { mainW, sideW0 } = normalizeBjBetsBeforeDeal();
    const sideSum = getBjSideSum(sideW0);

    if (isMultiplayer) {
      if (mainW < currentBjTier.minBet) {
        setDealError(`Main bet must be at least ${money(currentBjTier.minBet)}. Side bets only are not allowed.`);
        return;
      }
      const totalBet = mainW + sideSum;
      if (totalBet > bankroll) {
        setDealError('Insufficient bankroll for this bet.');
        return;
      }

      setDealError('');
      const currentBettor = currentMpBettor;
      const updatedWagersMap = {
        ...mpWagersPerPlayer,
        [currentBettor.id]: {
          mainBet: mainW,
          sideWagers: { ...sideW0 },
          totalBet,
        },
      };
      setMpWagersPerPlayer(updatedWagersMap);

      setSessions((prev) => {
        const updated = prev.map((s) => {
          if (s.id === activeSessionId) {
            const updatedPlayers = (s.players || []).map((p) => {
              if (p.id === currentBettor.id) {
                return { ...p, bankroll: Math.round(p.bankroll - totalBet) };
              }
              return p;
            });
            return { ...s, players: updatedPlayers };
          }
          return s;
        });
        persistCasinoSessions(updated, activeSessionId);
        return updated;
      });

      if (mpCurrentBetIndex < activeBettors.length - 1) {
        setMpCurrentBetIndex((prev) => prev + 1);
        setWagers([0, 0]);
        setWagerInputTexts(['0', '0']);
        setSideWagers([
          { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
          { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
        ]);
        setBjSideInputTexts([
          { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
          { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
        ]);
        return;
      }

      setMpStage('action');
      setMpCurrentActionIndex(0);

      const dCard1 = drawBjCard();
      const dCard2 = drawBjCard(true);
      const initialDealerCards = [dCard1, dCard2];
      setDealerCards(initialDealerCards);

      // Pre-deal cards for ALL active bettors upfront
      const allPlayerHandsMap = {};
      activeBettors.forEach((bettor) => {
        const bettorWagers = updatedWagersMap[bettor.id] || { mainBet: 0, totalBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 } };
        const safeSideWagers = bettorWagers.sideWagers || { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
        const pCard1 = drawBjCard();
        const pCard2 = drawBjCard();

        const pairsEval = safeSideWagers.pairs > 0 ? evaluatePerfectPairs(pCard1, pCard2) : { win: false };
        const twentyOneEval = safeSideWagers.twentyOne > 0 ? evaluate21Plus3(pCard1, pCard2, dCard1) : { win: false };
        const sevensEval = safeSideWagers.sevens > 0 ? evaluate777(pCard1, pCard2, dCard1) : { win: false };
        const luckyEval = safeSideWagers.luckyLucky > 0 ? evaluateLuckyLucky(pCard1, pCard2, dCard1) : { win: false };

        allPlayerHandsMap[bettor.id] = {
          slot: {
            slotIndex: 0,
            active: true,
            originalBet: bettorWagers.mainBet,
            insuranceBet: 0,
            sideWagers: { ...bettorWagers.sideWagers },
            sideResults: { pairs: pairsEval, twentyOne: twentyOneEval, sevens: sevensEval, luckyLucky: luckyEval, buster: { win: false, pending: true } },
            hands: [
              {
                cards: [pCard1, pCard2],
                bet: bettorWagers.mainBet,
                isSplit: false,
                isDoubled: false,
                isSurrendered: false,
                isFinished: false,
                paidOut: false,
                outcome: null,
                payout: 0,
              },
            ],
          },
        };
      });
      setMpPlayerHands(allPlayerHandsMap);

      const player1Slot = allPlayerHandsMap[activeBettors[0].id].slot;
      if (dCard1.rank === 'A') {
        setSlots([player1Slot, { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] }]);
        setGamePhase('insurance');
        return;
      }

      if (isDealerNaturalBlackjack(initialDealerCards)) {
        settleMpDealerNaturalBlackjack(allPlayerHandsMap, initialDealerCards);
        return;
      }

      setSlots([player1Slot, { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] }]);
      startPlayerTurn([player1Slot], initialDealerCards, activeBettors[0].bankroll);
      return;
    }

    if (mainW <= 0 && sideSum <= 0) {
      setDealError('Place a main bet to deal.');
      return;
    }

    if (mainW < currentBjTier.minBet) {
      setDealError(`Main bet must be at least ${money(currentBjTier.minBet)}. Side bets only are not allowed.`);
      return;
    }

    const totalBet = mainW + sideSum;

    if (totalBet <= 0 || totalBet > bankroll) {
      setDealError('Insufficient bankroll for this bet.');
      return;
    }

    roundStartBankrollRef.current = bankroll;
    setLastWagers([mainW, 0]);
    setLastSideWagers([
      { ...sideW0 },
      { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
    ]);
    setDealError('');

    const dCard1 = drawBjCard();
    const dCard2 = drawBjCard(true);
    const initialDealerCards = [dCard1, dCard2];

    let sideWinsReturn = 0;

    const newSlots = slots.map((s, idx) => {
      const slotMainW = idx === 0 ? mainW : 0;
      const sideW = idx === 0 ? sideW0 : { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };

      if (idx === 0 && slotMainW >= currentBjTier.minBet) {
        const card1 = drawBjCard();
        const card2 = drawBjCard();

        const pairsEval = sideW.pairs > 0 ? evaluatePerfectPairs(card1, card2) : { win: false };
        const twentyOneEval = sideW.twentyOne > 0 ? evaluate21Plus3(card1, card2, dCard1) : { win: false };
        const sevensEval = sideW.sevens > 0 ? evaluate777(card1, card2, dCard1) : { win: false };
        const luckyEval = sideW.luckyLucky > 0 ? evaluateLuckyLucky(card1, card2, dCard1) : { win: false };
        const triLuxEval = sideW.triLux > 0 ? evaluateTriLux(card1, card2, dCard1) : { win: false };

        if (pairsEval.win) sideWinsReturn += sideW.pairs * (pairsEval.multiplier + 1);
        if (twentyOneEval.win) sideWinsReturn += sideW.twentyOne * (twentyOneEval.multiplier + 1);
        if (sevensEval.win) sideWinsReturn += sideW.sevens * (sevensEval.multiplier + 1);
        if (luckyEval.win) sideWinsReturn += sideW.luckyLucky * (luckyEval.multiplier + 1);
        if (triLuxEval.win) sideWinsReturn += sideW.triLux * (triLuxEval.multiplier + 1);

        return {
          slotIndex: idx,
          active: true,
          originalBet: slotMainW,
          insuranceBet: 0,
          sideWagers: { ...sideW },
          sideResults: {
            pairs: pairsEval,
            twentyOne: twentyOneEval,
            sevens: sevensEval,
            luckyLucky: luckyEval,
            triLux: triLuxEval,
            potOfGold: { win: false, pending: true },
            buster: { win: false, pending: true },
          },
          hands: [
            {
              cards: [card1, card2],
              bet: slotMainW,
              freeStake: 0,
              freeTokens: 0,
              isSplit: false,
              isDoubled: false,
              isSurrendered: false,
              isFinished: false,
              paidOut: false,
              outcome: null,
              payout: 0,
            },
          ],
        };
      }
      return { slotIndex: idx, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] };
    });

    setActiveSlotIdx(0);
    setActiveHandIdx(0);
    setSlots(newSlots);
    setDealerCards(initialDealerCards);
    setResultBanner(null);

    // Record round start bankroll; do not subtract bets upfront
    roundStartBankrollRef.current = bankroll;

    if (dCard1.rank === 'A') {
      setGamePhase('insurance');
    } else {
      startPlayerTurn(newSlots, initialDealerCards, bankroll);
    }
  };

  const startPlayerTurn = (currentSlots, currentDealerCards, currentBal = bankroll) => {
    const dealerIsBJ = isDealerNaturalBlackjack(currentDealerCards);

    if (dealerIsBJ) {
      const revealedDealer = currentDealerCards.map((c) => ({ ...c, hidden: false }));
      setDealerCards(revealedDealer);
      settleGame(currentSlots, revealedDealer, currentBal);
      return;
    }

    let totalBJReturns = 0;
    const processedSlots = currentSlots.map((slot) => {
      if (!slot.active) return slot;
      // A buster side bet only pays if the dealer busts, so a player blackjack must not
      // be paid out before the dealer has played the hand out.
      const defersBlackjack = (slot.sideWagers?.buster || 0) > 0;
      const updatedHands = slot.hands.map((h) => {
        if (h.evenMoneyAccepted) {
          return {
            ...h,
            isFinished: true,
            paidOut: true,
            outcome: 'win',
            payout: h.bet * 2,
          };
        }
        const info = calculateHandTotal(h.cards, h.isSplit);
        if (info.isBlackjack && !h.paidOut) {
          if (defersBlackjack) return { ...h, isFinished: true };
          const payoutAmount = Math.round(h.bet * (isUnfair ? 2.2 : 2.5));
          totalBJReturns += payoutAmount;
          return {
            ...h,
            isFinished: true,
            paidOut: true,
            outcome: 'bj',
            payout: payoutAmount,
          };
        }
        return h;
      });
      return { ...slot, hands: updatedHands };
    });

    let liveBal = currentBal;
    if (totalBJReturns > 0) {
      liveBal += totalBJReturns;
      if (!isMultiplayer) {
        updateSessionStats(totalBJReturns, liveBal, { checkBust: false, incrementRound: false });
      }
    }
    setSlots(processedSlots);

    let firstUnfinishedSlot = -1;
    let firstUnfinishedHand = -1;

    for (let sIdx = 0; sIdx < processedSlots.length; sIdx++) {
      const slot = processedSlots[sIdx];
      if (slot.active) {
        const hIdx = slot.hands.findIndex((h) => !h.isFinished);
        if (hIdx >= 0) {
          firstUnfinishedSlot = sIdx;
          firstUnfinishedHand = hIdx;
          break;
        }
      }
    }

    if (firstUnfinishedSlot === -1) {
      if (isMultiplayer && mpStage === 'action') {
        const currentActionPlayer = activeBettors[mpCurrentActionIndex];
        const updatedHandsMap = {
          ...mpPlayerHands,
          [currentActionPlayer.id]: { slot: processedSlots[0] },
        };
        setMpPlayerHands(updatedHandsMap);

        if (mpCurrentActionIndex < activeBettors.length - 1) {
          const nextIndex = mpCurrentActionIndex + 1;
          setMpCurrentActionIndex(nextIndex);
          const nextPlayer = activeBettors[nextIndex];
          let nextSlot = updatedHandsMap[nextPlayer.id]?.slot;

          if (!nextSlot) {
            const nextPlayerWagers = mpWagersPerPlayer[nextPlayer.id] || { mainBet: 0, totalBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 } };
            const safeNextSideWagers = nextPlayerWagers.sideWagers || { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
            const pCard1 = drawBjCard();
            const pCard2 = drawBjCard();
            const dCard1 = currentDealerCards[0];

            const pairsEval = safeNextSideWagers.pairs > 0 ? evaluatePerfectPairs(pCard1, pCard2) : { win: false };
            const twentyOneEval = safeNextSideWagers.twentyOne > 0 ? evaluate21Plus3(pCard1, pCard2, dCard1) : { win: false };
            const sevensEval = safeNextSideWagers.sevens > 0 ? evaluate777(pCard1, pCard2, dCard1) : { win: false };
            const luckyEval = safeNextSideWagers.luckyLucky > 0 ? evaluateLuckyLucky(pCard1, pCard2, dCard1) : { win: false };

            nextSlot = {
              slotIndex: 0,
              active: true,
              originalBet: nextPlayerWagers.mainBet,
              insuranceBet: 0,
              sideWagers: { ...nextPlayerWagers.sideWagers },
              sideResults: { pairs: pairsEval, twentyOne: twentyOneEval, sevens: sevensEval, luckyLucky: luckyEval, buster: { win: false, pending: true } },
              hands: [
                {
                  cards: [pCard1, pCard2],
                  bet: nextPlayerWagers.mainBet,
                  isSplit: false,
                  isDoubled: false,
                  isSurrendered: false,
                  isFinished: false,
                  paidOut: false,
                  outcome: null,
                  payout: 0,
                },
              ],
            };
          }

          setSlots([nextSlot, { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] }]);
          startPlayerTurn([nextSlot], currentDealerCards, nextPlayer.bankroll);
          return;
        }
      }
      const busterBlackjackPending = processedSlots.some(
        (slot) =>
          slot.active &&
          (slot.sideWagers?.buster || 0) > 0 &&
          slot.hands.some((h) => !h.paidOut && calculateHandTotal(h.cards, h.isSplit).isBlackjack)
      );
      if (busterBlackjackPending) {
        runDealerTurn(processedSlots);
        return;
      }

      const revealedDealer = currentDealerCards.map((c) => ({ ...c, hidden: false }));
      setDealerCards(revealedDealer);
      settleGame(processedSlots, revealedDealer, liveBal);
      return;
    }

    setActiveSlotIdx(firstUnfinishedSlot);
    setActiveHandIdx(firstUnfinishedHand);
    setGamePhase('player_turn');
  };

  const handleInsuranceDecision = (accept, slotIdx = 0) => {
    if (gamePhase !== 'insurance') return;
    const slot = slots[slotIdx];
    if (!slot || !slot.active) return;
    if (!accept) {
      handleFinishInsurancePhase(slots, bankroll);
      return;
    }
    const insBet = Math.round(slot.originalBet / 2);
    if (insBet <= 0 || insBet > bankroll) return;

    const updatedSlots = slots.map((s, idx) => (idx === slotIdx ? { ...s, insuranceBet: insBet } : s));
    setSlots(updatedSlots);

    if (isMultiplayer && mpStage === 'action') {
      const actingPlayer = activeBettors[mpCurrentActionIndex];
      const nextBal = Math.max(0, Math.round((actingPlayer?.bankroll ?? bankroll) - insBet));
      if (actingPlayer) {
        setMpPlayerHands((prev) => ({
          ...prev,
          [actingPlayer.id]: { slot: updatedSlots[0] },
        }));
        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId) {
              const updatedPlayers = (s.players || []).map((p) => {
                if (p.id === actingPlayer.id) {
                  return { ...p, bankroll: Math.max(0, Math.round(p.bankroll - insBet)) };
                }
                return p;
              });
              return { ...s, players: updatedPlayers };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });
      }
      handleFinishInsurancePhase(updatedSlots, nextBal);
    } else {
      const nextBal = bankroll - insBet;
      updateSessionStats(-insBet, nextBal, { checkBust: false, incrementRound: false });
      handleFinishInsurancePhase(updatedSlots, nextBal);
    }
  };

  const handleEvenMoneyDecision = (accept) => {
    if (gamePhase !== 'insurance') return;
    const slot = slots[0];
    if (!slot || !slot.active || !slot.hands?.[0]) return;

    const updatedSlots = accept
      ? slots.map((s, idx) =>
          idx === 0
            ? {
                ...s,
                hands: s.hands.map((h, hIdx) =>
                  hIdx === 0
                    ? {
                        ...h,
                        evenMoneyAccepted: true,
                        isFinished: true,
                        paidOut: true,
                        outcome: 'win',
                        payout: h.bet * 2,
                      }
                    : h
                ),
              }
            : s
        )
      : slots;

    setSlots(updatedSlots);

    if (isMultiplayer && mpStage === 'action') {
      handleFinishInsurancePhase(updatedSlots, bankroll);
      return;
    }

    const revealedDealer = dealerCards.map((c) => ({ ...c, hidden: false }));
    setDealerCards(revealedDealer);
    settleGame(updatedSlots, revealedDealer, bankroll);
  };

  const handleFinishInsurancePhase = (overrideSlots = slots, overrideBal = bankroll) => {
    if (isMultiplayer && mpStage === 'action') {
      const currentPlayer = activeBettors[mpCurrentActionIndex];
      const updatedHandsMap = currentPlayer
        ? { ...mpPlayerHands, [currentPlayer.id]: { slot: overrideSlots[0] } }
        : { ...mpPlayerHands };
      setMpPlayerHands(updatedHandsMap);

      if (mpCurrentActionIndex < activeBettors.length - 1) {
        const nextIndex = mpCurrentActionIndex + 1;
        setMpCurrentActionIndex(nextIndex);
        const nextPlayer = activeBettors[nextIndex];
        const nextSlot = updatedHandsMap[nextPlayer.id]?.slot;
        if (nextSlot) {
          setSlots([nextSlot, { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] }]);
        }
        return;
      }

      if (isDealerNaturalBlackjack(dealerCards)) {
        settleMpDealerNaturalBlackjack(updatedHandsMap, dealerCards);
        return;
      }

      setMpCurrentActionIndex(0);
      const firstPlayer = activeBettors[0];
      const firstSlot = updatedHandsMap[firstPlayer.id]?.slot || overrideSlots[0];
      setSlots([firstSlot, { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] }]);
      const firstBal = firstPlayer.id === currentPlayer?.id ? overrideBal : firstPlayer.bankroll;
      startPlayerTurn([firstSlot], dealerCards, firstBal);
      return;
    }

    startPlayerTurn(overrideSlots, dealerCards, overrideBal);
  };

  const activeSlot = slots[activeSlotIdx];
  const activeHand = activeSlot?.hands?.[activeHandIdx];
  const activeHandInfo = activeHand ? calculateHandTotal(activeHand.cards, activeHand.isSplit) : null;

  const advanceHand = (updatedSlots, startSlotIdx = activeSlotIdx, startHandIdx = activeHandIdx) => {
    let normalizedSlots = updatedSlots;
    let nextSlotIdx = -1;
    let nextHandIdx = -1;

    for (let sIdx = startSlotIdx; sIdx < normalizedSlots.length; sIdx++) {
      const sl = normalizedSlots[sIdx];
      if (!sl || !sl.active) continue;
      const firstH = sIdx === startSlotIdx ? startHandIdx + 1 : 0;
      for (let hIdx = firstH; hIdx < sl.hands.length; hIdx++) {
        const nextHand = sl.hands[hIdx];
        if (nextHand.isFinished) continue;
        const nextTotalInfo = calculateHandTotal(nextHand.cards, nextHand.isSplit);
        if (nextTotalInfo.total === 21 || nextTotalInfo.isBust) {
          normalizedSlots = normalizedSlots.map((s, i) =>
            i === sIdx
              ? {
                  ...s,
                  hands: s.hands.map((h, j) => (j === hIdx ? { ...h, isFinished: true } : h)),
                }
              : s
          );
          continue;
        }
        nextSlotIdx = sIdx;
        nextHandIdx = hIdx;
        break;
      }
      if (nextSlotIdx !== -1) break;
    }

    if (normalizedSlots !== updatedSlots) {
      setSlots(normalizedSlots);
    }

    if (nextSlotIdx !== -1 && nextHandIdx !== -1) {
      setActiveSlotIdx(nextSlotIdx);
      setActiveHandIdx(nextHandIdx);
      return;
    }

    if (isMultiplayer && mpStage === 'action') {
      const currentActionPlayer = activeBettors[mpCurrentActionIndex];
      const updatedHandsMap = {
        ...mpPlayerHands,
        [currentActionPlayer.id]: { slot: normalizedSlots[0] },
      };
      setMpPlayerHands(updatedHandsMap);

      if (mpCurrentActionIndex < activeBettors.length - 1) {
        const nextIndex = mpCurrentActionIndex + 1;
        setMpCurrentActionIndex(nextIndex);
        const nextPlayer = activeBettors[nextIndex];
        let nextSlot = updatedHandsMap[nextPlayer.id]?.slot;

        if (!nextSlot) {
          const nextPlayerWagers = mpWagersPerPlayer[nextPlayer.id] || { mainBet: 0, totalBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 } };
          const safeNextSideWagers = nextPlayerWagers.sideWagers || { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 };
          const pCard1 = drawBjCard();
          const pCard2 = drawBjCard();
          const dCard1 = dealerCards[0];

          const pairsEval = safeNextSideWagers.pairs > 0 ? evaluatePerfectPairs(pCard1, pCard2) : { win: false };
          const twentyOneEval = safeNextSideWagers.twentyOne > 0 ? evaluate21Plus3(pCard1, pCard2, dCard1) : { win: false };
          const sevensEval = safeNextSideWagers.sevens > 0 ? evaluate777(pCard1, pCard2, dCard1) : { win: false };
          const luckyEval = safeNextSideWagers.luckyLucky > 0 ? evaluateLuckyLucky(pCard1, pCard2, dCard1) : { win: false };

          nextSlot = {
            slotIndex: 0,
            active: true,
            originalBet: nextPlayerWagers.mainBet,
            insuranceBet: 0,
            sideWagers: { ...nextPlayerWagers.sideWagers },
            sideResults: { pairs: pairsEval, twentyOne: twentyOneEval, sevens: sevensEval, luckyLucky: luckyEval, buster: { win: false, pending: true } },
            hands: [
              {
                cards: [pCard1, pCard2],
                bet: nextPlayerWagers.mainBet,
                isSplit: false,
                isDoubled: false,
                isSurrendered: false,
                isFinished: false,
                paidOut: false,
                outcome: null,
                payout: 0,
              },
            ],
          };
        }

        setSlots([nextSlot, { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] }]);
        startPlayerTurn([nextSlot], dealerCards, nextPlayer.bankroll);
        return;
      }
    }

    runDealerTurn(normalizedSlots);
  };

  const handleHit = () => {
    if (gamePhase !== 'player_turn' || !activeHand || activeHand.isFinished || isActionPending) return;
    const newCard = drawBjCard();
    const newCards = [...activeHand.cards, newCard];
    const totalInfo = calculateHandTotal(newCards, activeHand.isSplit);

    const curSlotIdx = activeSlotIdx;
    const curHandIdx = activeHandIdx;
    const updatedSlots = slots.map((s, sIdx) => {
      if (sIdx !== curSlotIdx) return s;
      const newHands = s.hands.map((h, hIdx) => {
        if (hIdx !== curHandIdx) return h;
        // Advantage mode: a fifth card without busting is an automatic Charlie win.
        const finished = totalInfo.isBust || totalInfo.total === 21 || (isAdvantage && newCards.length >= 5);
        return {
          ...h,
          cards: newCards,
          isFinished: finished,
        };
      });
      return {
        ...s,
        hands: newHands,
      };
    });

    setSlots(updatedSlots);

    if (totalInfo.isBust || totalInfo.total === 21 || (isAdvantage && newCards.length >= 5)) {
      setIsActionPending(true);
      setTimeout(() => {
        setIsActionPending(false);
        advanceHand(updatedSlots, curSlotIdx, curHandIdx);
      }, 350);
    }
  };

  const handleStand = () => {
    if (gamePhase !== 'player_turn' || !activeHand || activeHand.isFinished || isActionPending) return;
    const curSlotIdx = activeSlotIdx;
    const curHandIdx = activeHandIdx;
    const updatedSlots = slots.map((s, sIdx) => {
      if (sIdx !== curSlotIdx) return s;
      const newHands = s.hands.map((h, hIdx) => {
        if (hIdx !== curHandIdx) return h;
        return { ...h, isFinished: true };
      });
      return { ...s, hands: newHands };
    });

    setSlots(updatedSlots);
    advanceHand(updatedSlots, curSlotIdx, curHandIdx);
  };

  const handleDouble = () => {
    if (gamePhase !== 'player_turn' || !activeHand || activeHand.isFinished || isActionPending) return;
    if (isSpanish21 && isRigged && activeHand.cards.length !== 2) {
      setDealError('Double Down is only allowed on the first two cards in Rigged mode.');
      return;
    }
    if (activeHand.cards.length !== 2 && !isSpanish21) return;
    if (isRigged && activeHand.isSplit && !isSpanish21) {
      setDealError('Doubling After Split (DAS) is banned in Rigged mode.');
      return;
    }
    if (isSpanish21 && isUnfair && activeHand.isSplit) {
      setDealError('Re-doubling after a split is not allowed under Unfair House Rules.');
      return;
    }
    const doubleInfo = calculateHandTotal(activeHand.cards, activeHand.isSplit);
    if (isRigged && !isSpanish21 && doubleInfo.total !== 10 && doubleInfo.total !== 11) {
      setDealError('Double Down is only allowed on totals of 10 or 11 in Rigged mode.');
      return;
    }
    const extraBet = activeHand.bet;
    // Free double: house covers the second wager on a hard 9, 10 or 11.
    const isFreeDouble =
      isFreeBet &&
      !doubleInfo.isSoft &&
      [9, 10, 11].includes(doubleInfo.total) &&
      !(isUnfair && doubleInfo.total === 9);

    if (!isFreeDouble && extraBet > bankroll) return;

    if (isFreeDouble) {
      // Nothing is deducted: the free bet token covers the second wager.
    } else if (isMultiplayer) {
      const actingPlayer = activeBettors[mpCurrentActionIndex];
      if (actingPlayer) {
        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId) {
              const updatedPlayers = (s.players || []).map((p) => {
                if (p.id === actingPlayer.id) {
                  return { ...p, bankroll: Math.max(0, p.bankroll - extraBet) };
                }
                return p;
              });
              return { ...s, players: updatedPlayers };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });
      }
    } else {
      updateSessionStats(-extraBet, bankroll - extraBet, { checkBust: false, incrementRound: false });
    }

    const newCard = drawBjCard();
    const newCards = [...activeHand.cards, newCard];
    const curSlotIdx = activeSlotIdx;
    const curHandIdx = activeHandIdx;

    const updatedSlots = slots.map((s, sIdx) => {
      if (sIdx !== curSlotIdx) return s;
      const newHands = s.hands.map((h, hIdx) => {
        if (hIdx !== curHandIdx) return h;
        return {
          ...h,
          cards: newCards,
          bet: h.bet * 2,
          freeStake: (h.freeStake || 0) + (isFreeDouble ? h.bet : 0),
          freeTokens: (h.freeTokens || 0) + (isFreeDouble ? 1 : 0),
          isDoubled: true,
          doubledAfterHit: Boolean(h.doubledAfterHit) || h.cards.length > 2,
          isFinished: true,
        };
      });
      return { ...s, hands: newHands };
    });

    setSlots(updatedSlots);

    if (isSpanish21 && !isRigged) {
      setRescuePrompt({ slotIdx: curSlotIdx, handIdx: curHandIdx });
      return;
    }
    if (isMultiplayer) {
      setIsActionPending(true);
      setTimeout(() => {
        setIsActionPending(false);
        advanceHand(updatedSlots, curSlotIdx, curHandIdx);
      }, 300);
    } else {
      advanceHand(updatedSlots, curSlotIdx, curHandIdx);
    }
  };

  const handleDoubleRescue = () => {
    if (!rescuePrompt) return;
    const { slotIdx, handIdx } = rescuePrompt;
    const updatedSlots = slots.map((s, sIdx) => {
      if (sIdx !== slotIdx) return s;
      return {
        ...s,
        hands: s.hands.map((h, hIdx) => (hIdx === handIdx ? { ...h, isRescued: true, isFinished: true } : h)),
      };
    });
    setSlots(updatedSlots);
    setRescuePrompt(null);
    advanceHand(updatedSlots, slotIdx, handIdx);
  };

  const handleRescueContinue = () => {
    if (!rescuePrompt) return;
    const { slotIdx, handIdx } = rescuePrompt;
    setRescuePrompt(null);
    advanceHand(slots, slotIdx, handIdx);
  };

  const handleSurrender = () => {
    if (gamePhase !== 'player_turn' || !activeHand || activeHand.isFinished || isActionPending) return;
    if (isFreeBet) {
      setDealError('Surrender is not available in Free Bet Blackjack.');
      return;
    }
    if (activeHand.cards.length !== 2 || activeHand.isSplit) return;
    const curSlotIdx = activeSlotIdx;
    const curHandIdx = activeHandIdx;

    const updatedSlots = slots.map((s, sIdx) => {
      if (sIdx !== curSlotIdx) return s;
      const newHands = s.hands.map((h, hIdx) => {
        if (hIdx !== curHandIdx) return h;
        return {
          ...h,
          isSurrendered: true,
          isFinished: true,
        };
      });
      return { ...s, hands: newHands };
    });

    setSlots(updatedSlots);
    advanceHand(updatedSlots, curSlotIdx, curHandIdx);
  };

  const handleSplit = () => {
    if (gamePhase !== 'player_turn' || !activeHand || activeHand.isFinished || isActionPending) return;
    if (activeHand.cards.length !== 2) return;
    if (!canSplitCards(activeHand.cards[0], activeHand.cards[1])) return;
    if (activeSlot && activeSlot.hands.length >= 4) return;
    if (isUnfair && activeHand.isSplit && activeHand.cards[0]?.rank === 'A') {
      setDealError('Resplitting Aces is not allowed under Unfair House Rules.');
      return;
    }

    const extraBet = activeHand.bet;
    const pairRank = activeHand.cards[0]?.rank;
    // Free split: house covers the second hand for pairs of 2s–9s and Aces
    // (never 10-value pairs). Rigged removes Aces and 9s.
    const isFreeSplit =
      isFreeBet &&
      pairRank === activeHand.cards[1]?.rank &&
      pairRank !== '10' &&
      !['J', 'Q', 'K'].includes(pairRank) &&
      !(isRigged && (pairRank === 'A' || pairRank === '9'));

    if (!isFreeSplit && extraBet > bankroll) return;

    if (isFreeSplit) {
      // Nothing is deducted: the free bet token covers the second hand.
    } else if (isMultiplayer) {
      const actingPlayer = activeBettors[mpCurrentActionIndex];
      if (actingPlayer) {
        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId) {
              const updatedPlayers = (s.players || []).map((p) => {
                if (p.id === actingPlayer.id) {
                  return { ...p, bankroll: Math.max(0, p.bankroll - extraBet) };
                }
                return p;
              });
              return { ...s, players: updatedPlayers };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });
      }
    } else {
      updateSessionStats(-extraBet, bankroll - extraBet, { checkBust: false, incrementRound: false });
    }

    const cardA = activeHand.cards[0];
    const cardB = activeHand.cards[1];

    const newCardA = drawBjCard();
    const newCardB = drawBjCard();

    const infoA = calculateHandTotal([cardA, newCardA], true);
    const infoB = calculateHandTotal([cardB, newCardB], true);

    const handA = {
      cards: [cardA, newCardA],
      bet: activeHand.bet,
      freeStake: activeHand.freeStake || 0,
      freeTokens: activeHand.freeTokens || 0,
      isSplit: true,
      isDoubled: false,
      isSurrendered: false,
      isFinished: infoA.total === 21,
      paidOut: false,
      outcome: null,
      payout: 0,
    };

    const handB = {
      cards: [cardB, newCardB],
      bet: activeHand.bet,
      freeStake: isFreeSplit ? activeHand.bet : 0,
      freeTokens: (activeHand.freeTokens || 0) + (isFreeSplit ? 1 : 0),
      isSplit: true,
      isDoubled: false,
      isSurrendered: false,
      isFinished: infoB.total === 21,
      paidOut: false,
      outcome: null,
      payout: 0,
    };

    const curSlotIdx = activeSlotIdx;
    const curHandIdx = activeHandIdx;
    const updatedSlots = slots.map((s, sIdx) => {
      if (sIdx !== curSlotIdx) return s;
      const newHands = [];
      s.hands.forEach((h, hIdx) => {
        if (hIdx === curHandIdx) {
          newHands.push(handA, handB);
        } else {
          newHands.push(h);
        }
      });
      return { ...s, hands: newHands };
    });

    setSlots(updatedSlots);

    if (infoA.total === 21) {
      setIsActionPending(true);
      setTimeout(() => {
        setIsActionPending(false);
        advanceHand(updatedSlots, curSlotIdx, curHandIdx);
      }, 350);
    }
  };

  const runDealerTurn = (currentSlots) => {
    setGamePhase('dealer_turn');

    let dCards = dealerCards.map((c) => ({ ...c, hidden: false }));
    setDealerCards(dCards);

    const hasLivePlayerHand = currentSlots.some((s) =>
      s.active &&
      s.hands.some((h) => {
        if (h.paidOut) return false;
        const info = calculateHandTotal(h.cards, h.isSplit);
        return !h.isSurrendered && !info.isBust;
      })
    );

    if (!hasLivePlayerHand) {
      settleGame(currentSlots, dCards);
      return;
    }

    const drawDealerLoop = () => {
      let info = calculateHandTotal(dCards);
      const hitsSoft17 = isUnfair || isFreeBet || (isSpanish21 && !isAdvantage);
      const shouldDealerHit = hitsSoft17
        ? (info.total < 17 || (info.total === 17 && info.isSoft))
        : (info.total < 17);
      if (shouldDealerHit) {
        const c = drawBjCard();
        dCards = [...dCards, c];
        setDealerCards(dCards);
        setTimeout(drawDealerLoop, 500);
      } else {
        settleGame(currentSlots, dCards);
      }
    };

    setTimeout(drawDealerLoop, 500);
  };

  const settleGame = (finalSlots, finalDealerCards, liveBal = bankroll) => {
    setGamePhase('settled');

    const dealerInfo = calculateHandTotal(finalDealerCards);
    const dealerBJ = finalDealerCards.length === 2 && dealerInfo.total === 21;
    const bjMultiplier = isUnfair ? 2.2 : 2.5;
    // Free Bet Blackjack turns a dealer 22 bust into a push; Rigged adds 23 and
    // Advantage removes the rule entirely.
    const dealerPushTotals = isFreeBet ? (isRigged ? [22, 23] : isAdvantage ? [] : [22]) : isRigged ? [22] : [];
    const sideReturnFor = (sideWagers = {}, sideResults = {}, hands = []) => {
      let total = 0;
      ['pairs', 'twentyOne', 'sevens', 'luckyLucky', 'triLux'].forEach((key) => {
        if ((sideWagers[key] || 0) > 0 && sideResults[key]?.win) {
          total += sideWagers[key] * (sideResults[key].multiplier + 1);
        }
      });
      if ((sideWagers.matchDealer || 0) > 0) {
        const md = evaluateMatchTheDealer(hands[0]?.cards || [], finalDealerCards?.[0], { isUnfair, isRigged });
        if (md.win) total += sideWagers.matchDealer * (md.multiplier + 1);
      }
      if ((sideWagers.potOfGold || 0) > 0) {
        const tokens = hands.reduce((max, h) => Math.max(max, h.freeTokens || 0), 0);
        const pg = evaluatePotOfGold(tokens);
        if (pg.win) total += sideWagers.potOfGold * (pg.multiplier + 1);
      }
      return Math.round(total);
    };

    if (isMultiplayer && mpStage === 'action') {
      const roundResultsList = activeBettors.map((p) => {
        const playerHandData = mpPlayerHands[p.id] || (p.id === activeBettors[activeBettors.length - 1]?.id ? { slot: finalSlots[0] } : null);
        const slot = playerHandData?.slot;
        if (!slot) return { playerId: p.id, playerName: p.name, totalBet: 0, totalPayout: 0, mainPlaced: 0, mainReturns: 0, mainNet: 0, sidePlaced: 0, sideReturns: 0, sideNet: 0, netProfit: 0, summaryText: 'No bets' };

        const handsBetSum = (slot.hands || []).reduce((s, h) => s + (h.bet || 0), 0);
        const handsFreeStake = (slot.hands || []).reduce((s, h) => s + (h.freeStake || 0), 0);
        const extraFromDoubleOrSplit = Math.max(0, handsBetSum - slot.originalBet);
        const mainPlaced = slot.originalBet + extraFromDoubleOrSplit - handsFreeStake;
        let mainReturns = 0;
        let sidePlaced = 0;
        let sideReturns = 0;

        Object.values(slot.sideWagers || {}).forEach((v) => { sidePlaced += v; });

        sideReturns += sideReturnFor(slot.sideWagers, slot.sideResults, slot.hands);

        if (slot.sideWagers?.buster > 0 && dealerInfo.isBust) {
          const playerHasBJ = slot.hands.some((h) => calculateHandTotal(h.cards, h.isSplit).isBlackjack);
          const busterEval = evaluateBuster(finalDealerCards, playerHasBJ);
          if (busterEval.win) sideReturns += slot.sideWagers.buster * (busterEval.multiplier + 1);
        }

        slot.hands.forEach((h) => {
          const hInfo = calculateHandTotal(h.cards, h.isSplit);
          const freeStake = h.freeStake || 0;
          if (h.evenMoneyAccepted) {
            mainReturns += h.bet * 2;
          } else if (h.isSurrendered) {
            mainReturns += Math.round((h.bet - freeStake) / 2);
          } else if (!hInfo.isBust) {
            if (hInfo.isBlackjack) {
              if (dealerBJ) mainReturns += h.bet - freeStake;
              else mainReturns += Math.round(h.bet * bjMultiplier);
            } else if (isAdvantage && h.cards.length >= 5) {
              mainReturns += 2 * h.bet - freeStake;
            } else if (!dealerBJ) {
              if (dealerPushTotals.includes(dealerInfo.total)) mainReturns += h.bet - freeStake;
              else if (dealerInfo.isBust || hInfo.total > dealerInfo.total) mainReturns += 2 * h.bet - freeStake;
              else if (hInfo.total === dealerInfo.total) mainReturns += h.bet - freeStake;
            }
          }
        });

        const insPlaced = slot.insuranceBet || 0;
        const insReturns = (insPlaced > 0 && dealerBJ) ? Math.round(insPlaced * 3) : 0;
        sidePlaced += insPlaced;
        sideReturns += insReturns;

        const totalPlaced = Math.round(mainPlaced + sidePlaced);
        const totalReturns = Math.round(mainReturns + sideReturns);
        const mainNet = Math.round(mainReturns - mainPlaced);
        const sideNet = Math.round(sideReturns - sidePlaced);
        const netProfit = Math.round(totalReturns - totalPlaced);

        return {
          playerId: p.id,
          playerName: p.name,
          totalBet: totalPlaced,
          totalPayout: totalReturns,
          mainPlaced,
          mainReturns: Math.round(mainReturns),
          mainNet,
          sidePlaced,
          sideReturns: Math.round(sideReturns),
          sideNet,
          netProfit,
          summaryText: netProfit > 0 ? `+${money(netProfit)}` : netProfit < 0 ? `-${money(Math.abs(netProfit))}` : '0',
        };
      });

      updateMpRoundSettlement(roundResultsList);
      return;
    }

    let mainPlaced = 0;
    let mainReturns = 0;
    let sidePlaced = 0;
    let sideReturns = 0;

    const settledSlots = finalSlots.map((slot) => {
      if (!slot.active) return slot;

      const handsBetSum = (slot.hands || []).reduce((s, h) => s + (h.bet || 0), 0);
      const handsFreeStake = (slot.hands || []).reduce((s, h) => s + (h.freeStake || 0), 0);
      mainPlaced += handsBetSum - handsFreeStake;
      sidePlaced += (slot.insuranceBet || 0);
      Object.values(slot.sideWagers || {}).forEach((v) => {
        sidePlaced += v;
      });

      sideReturns += sideReturnFor(slot.sideWagers, slot.sideResults, slot.hands);

      if (slot.insuranceBet > 0 && dealerBJ) {
        sideReturns += Math.round(slot.insuranceBet * 3);
      }

      let busterEval = { win: false };
      if (slot.sideWagers?.buster > 0 && dealerInfo.isBust) {
        const playerHasBJ = slot.hands.some((h) => calculateHandTotal(h.cards, h.isSplit).isBlackjack);
        busterEval = evaluateBuster(finalDealerCards, playerHasBJ);
        if (busterEval.win) {
          sideReturns += Math.round(slot.sideWagers.buster * (busterEval.multiplier + 1));
        }
      }

      const settledHands = slot.hands.map((h) => {
        const hInfo = calculateHandTotal(h.cards, h.isSplit);
        // A free bet token is never returned or lost: it only pays even money on a win.
        const freeStake = h.freeStake || 0;
        const winPayout = 2 * h.bet - freeStake;
        const pushPayout = h.bet - freeStake;
        let outcome = 'loss';
        let payout = 0;

        const s21BonusRaw = isSpanish21 && !h.isDoubled && !hInfo.isBust && hInfo.total === 21
          ? evaluateSpanish21Bonus(h.cards, finalDealerCards[0])
          : { win: false };
        const s21Bonus = s21BonusRaw.win && (!isRigged || s21BonusRaw.type === 'super') ? s21BonusRaw : { win: false };
        const s21SuperMultiplier = s21Bonus.type === 'super'
          ? (h.bet >= sideBetCap(currentBjTier, 25) ? 50 : 10)
          : 0;
        const s21SuperPayout = Math.round(s21SuperMultiplier * (currentBjTier.maxBet || 0));

        if (h.isRescued) {
          outcome = 'rescue';
          payout = Math.round(h.bet / 2);
        } else if (h.evenMoneyAccepted) {
          outcome = 'win';
          payout = h.bet * 2;
        } else if (h.isSurrendered) {
          outcome = 'surrender';
          payout = Math.round(pushPayout / 2);
        } else if (hInfo.isBust) {
          outcome = 'bust';
          payout = 0;
        } else if (isSpanish21) {
          if (hInfo.isBlackjack && !h.isSplit) {
            // A natural always beats a dealer natural; rigged flips that.
            if (dealerBJ && isRigged) {
              outcome = 'loss';
              payout = 0;
            } else {
              outcome = 'bj';
              payout = Math.round(h.bet * 2.5);
            }
          } else if (dealerBJ) {
            // Dealer blackjack still beats a non-natural 21, bonuses included.
            outcome = 'loss';
            payout = 0;
          } else if (s21Bonus.win) {
            outcome = s21Bonus.type === 'super' ? 'superbonus' : 'bonus';
            payout = s21Bonus.type === 'super' ? s21SuperPayout : Math.round(h.bet * (1 + s21Bonus.multiplier));
          } else if (hInfo.total === 21) {
            if (isRigged) {
              outcome = 'push';
              payout = h.bet;
            } else {
              outcome = 'win';
              payout = h.bet * 2;
            }
          } else if (isAdvantage && h.cards.length >= 5) {
            outcome = 'charlie';
            payout = h.bet * 2;
          } else if (dealerInfo.isBust || hInfo.total > dealerInfo.total) {
            outcome = 'win';
            payout = h.bet * 2;
          } else if (hInfo.total === dealerInfo.total) {
            outcome = 'push';
            payout = h.bet;
          } else {
            outcome = 'loss';
            payout = 0;
          }
        } else if (hInfo.isBlackjack) {
          if (dealerBJ) {
            outcome = 'push';
            payout = pushPayout;
          } else {
            outcome = 'bj';
            payout = Math.round(h.bet * bjMultiplier);
          }
        } else if (isAdvantage && h.cards.length >= 5) {
          outcome = 'charlie';
          payout = winPayout;
        } else if (dealerBJ) {
          outcome = 'loss';
          payout = 0;
        } else if (dealerPushTotals.includes(dealerInfo.total)) {
          outcome = 'push';
          payout = pushPayout;
        } else if (dealerInfo.isBust || hInfo.total > dealerInfo.total) {
          outcome = 'win';
          payout = winPayout;
        } else if (hInfo.total === dealerInfo.total) {
          outcome = 'push';
          payout = pushPayout;
        } else {
          outcome = 'loss';
          payout = 0;
        }

        mainReturns += payout;

        return {
          ...h,
          isFinished: true,
          paidOut: true,
          outcome,
          bonusLabel: s21Bonus.win ? s21Bonus.label : undefined,
          payout,
        };
      });

      const pogTokens = (slot.hands || []).reduce((m, h) => Math.max(m, h.freeTokens || 0), 0);
      const potOfGoldEval = isFreeBet ? evaluatePotOfGold(pogTokens) : null;

      return {
        ...slot,
        sideResults: {
          ...slot.sideResults,
          buster: busterEval,
          ...(potOfGoldEval ? { potOfGold: potOfGoldEval } : {}),
        },
        hands: settledHands,
      };
    });

    setSlots(settledSlots);

    // CHALLENGES: per-hand totals/softness and the dealer upcard
    try {
      const challengeHands = [];
      settledSlots.forEach((slot) => {
        (slot.hands || []).forEach((h) => {
          if (!h.cards || h.cards.length === 0) return;
          const info = calculateHandTotal(h.cards);
          challengeHands.push({
            total: info.total,
            isSoft: info.isSoft,
            won: ['win', 'bj', 'charlie'].includes(h.outcome),
          });
        });
      });
      const upcard = (dealerCards || [])[0];
      const upRank = upcard ? (upcard.rank === 'A' ? 'A' : upcard.rank === '10' ? '10' : upcard.rank) : null;
      const upKey = upRank === 'J' || upRank === 'Q' || upRank === 'K' ? upRank : upRank;
      recordChallenge(recordBlackjackRound, { hands: challengeHands, dealerUpcard: upKey });
      if (isFreeBet) {
        const tokenHands = [];
        settledSlots.forEach((slot) => {
          (slot.hands || []).forEach((h) => {
            if (!h.cards || h.cards.length === 0) return;
            tokenHands.push({ won: ['win', 'bj', 'charlie'].includes(h.outcome), freeTokens: h.freeTokens || 0 });
          });
        });
        const tokens = tokenHands.reduce((m, h) => Math.max(m, h.freeTokens), 0);
        recordChallenge(recordFreeBetRound, { pogTokens: tokens, hands: tokenHands });
      }
      if (isSpanish21) {
        const s21Hands = [];
        settledSlots.forEach((slot) => {
          (slot.hands || []).forEach((h) => {
            if (!h.cards || h.cards.length === 0) return;
            const info = calculateHandTotal(h.cards);
            s21Hands.push({
              won: ['win', 'bj', 'charlie'].includes(h.outcome),
              cards: h.cards.length,
              total: info.total,
              doubledAfterHit: Boolean(h.doubledAfterHit),
              rescued: Boolean(h.isRescued),
            });
          });
        });
        recordChallenge(recordSpanish21Round, { hands: s21Hands });
      }
    } catch {
      /* challenge tracking must never break a hand */
    }

    const totalReturns = Math.round(mainReturns + sideReturns);
    const totalWagersPlacedInRound = Math.round(mainPlaced + sidePlaced);
    const mainNetDelta = Math.round(mainReturns - mainPlaced);
    const sideNetDelta = Math.round(sideReturns - sidePlaced);
    const netProfit = Math.round(totalReturns - totalWagersPlacedInRound);
    const finalBal = Math.round((roundStartBankrollRef.current ?? bankroll) + netProfit);
    updateSessionStats(netProfit, finalBal, {
      checkBust: true,
      incrementRound: true,
      mainNetDelta,
      sideNetDelta,
      gameKey: isSpanish21 ? 'spanish21' : isFreeBet ? 'freebet' : 'blackjack',
    });

    const outcomeLabel = netProfit > 0
      ? `Win +${money(netProfit)}`
      : netProfit < 0
      ? `Lose -${money(Math.abs(netProfit))}`
      : 'Push';

    setResultBanner({
      type: netProfit > 0 ? 'win' : netProfit < 0 ? 'loss' : 'push',
      text: outcomeLabel,
    });
  };

  const handleResetForNextRound = () => {
    setGamePhase('betting');
    setActiveSlotIdx(0);
    setActiveHandIdx(0);
    setDealerCards([]);
    setSlots([
      { slotIndex: 0, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
      { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
    ]);
    setResultBanner(null);
    setDealError('');
  };

  // ==========================================
  // ROULETTE HANDLERS & ACCURATE ACCOUNTING
  // ==========================================
  const getRouletteMaxBet = (type) => {
    const min = currentRouletteTier.minBet;
    const cap = (value) => Math.max(min, Math.min(currentRouletteTier.maxBet, value));
    if (type === 'straight' || type === 'green') return cap(min * 5);
    if (type === 'split') return cap(min * 10);
    if (type === 'street' || type === 'trio') return cap(min * 15);
    if (type === 'corner' || type === 'first4' || type === 'basket') return cap(min * 20);
    if (type === 'sixline') return cap(min * 30);
    if (type === 'dozen' || type === 'column') return cap(min * 50);
    if (type === 'evenmoney') return cap(min * 100);
    return cap(min * 5);
  };

  const getRouletteBetKey = (type, label) => `${type}:${label}`;

  // Numbers whose straight-up already won in this challenge run; those spots lock out.
  const challengeWonNumbers = challengeMode ? Object.keys(challengeStateRef.current.roulette.numbers || {}) : [];

  const syncRouletteInputsFromBets = (betsList) => {
    const nextMap = {};
    (betsList || []).forEach((b) => {
      nextMap[getRouletteBetKey(b.type, b.label)] = String(b.wager || 0);
    });
    setRouletteInputTexts(nextMap);
  };

  const handlePlaceRouletteBet = (type, numbers, label) => {
    if (rouletteSpinning) return;
    setRouletteError('');
    const betVal = rouletteSelectedChip;
    const sortedNums = [...numbers].sort((a, b) => String(a).localeCompare(String(b)));
    const key = getRouletteBetKey(type, label);

    if (betVal === 'clear') {
      setRouletteBets((prev) => prev.filter((b) => !(b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)))));
      setRouletteInputTexts((prev) => ({ ...prev, [key]: '0' }));
      return;
    }

    if (challengeMode && type === 'straight' && sortedNums.length === 1 && challengeWonNumbers.includes(String(sortedNums[0]))) {
      setRouletteError('This number already hit its straight-up in this challenge.');
      return;
    }

    const maxBet = getRouletteMaxBet(type);
    const existingBet = rouletteBets.find((b) => b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)));
    if (challengeMode && type === 'straight' && !existingBet && rouletteBets.filter((b) => b.type === 'straight').length >= 2) {
      setRouletteError('Challenge rules: at most 2 straight-up numbers per spin.');
      return;
    }
    const currentWager = existingBet ? existingBet.wager : 0;
    const otherTotal = rouletteBets.reduce((s, b) => s + b.wager, 0) - currentWager;
    const maxAvail = Math.max(0, bankroll - otherTotal);

    if (betVal === 'max') {
      const targetMax = adjustBetToConstraints(Math.min(maxBet, maxAvail), {
        minBet: currentRouletteTier.chips[0],
        maxBet,
        step: currentRouletteTier.chips[0],
        maxBankroll: maxAvail,
      });
      if (targetMax <= 0) {
        setRouletteError('Insufficient bankroll for this bet.');
        return;
      }
      setRouletteBets((prev) => {
        const existingIdx = prev.findIndex((b) => b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)));
        if (existingIdx >= 0) {
          return prev.map((b, i) => (i === existingIdx ? { ...b, wager: targetMax } : b));
        }
        return [...prev, { id: Math.random(), type, numbers: sortedNums, wager: targetMax, label }];
      });
      setRouletteInputTexts((prev) => ({ ...prev, [key]: money(targetMax) }));
      return;
    }

    if (currentWager + betVal > maxBet) {
      setRouletteError(`Max bet for ${type.toUpperCase()} at this tier is ${money(maxBet)}.`);
      return;
    }

    const currentTotalBets = rouletteBets.reduce((s, b) => s + b.wager, 0);
    if (currentTotalBets + betVal > bankroll) {
      setRouletteError('Total wagers cannot exceed your bankroll.');
      return;
    }

    const nextWager = currentWager + betVal;
    setRouletteBets((prev) => {
      const existingIdx = prev.findIndex((b) => b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)));
      if (existingIdx >= 0) {
        return prev.map((b, i) => (i === existingIdx ? { ...b, wager: nextWager } : b));
      }
      return [...prev, { id: Math.random(), type, numbers: sortedNums, wager: nextWager, label }];
    });
    setRouletteInputTexts((prev) => ({ ...prev, [key]: money(nextWager) }));
  };

  const handleDirectRouletteBetChange = (type, numbers, label, text) => {
    if (rouletteSpinning) return;
    setRouletteError('');
    const key = getRouletteBetKey(type, label);
    const sortedNums = [...numbers].sort((a, b) => String(a).localeCompare(String(b)));
    setRouletteInputTexts((prev) => ({ ...prev, [key]: text }));

    const parsed = parseBetInput(text);
    const existing = rouletteBets.find((b) => b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)));
    const currentWager = existing ? existing.wager : 0;
    const otherTotal = rouletteBets.reduce((s, b) => s + b.wager, 0) - currentWager;
    const maxBet = getRouletteMaxBet(type);
    const clamped = Math.min(maxBet, Math.max(0, Math.min(parsed, Math.max(0, bankroll - otherTotal))));

    setRouletteBets((prev) => {
      const idx = prev.findIndex((b) => b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)));
      if (clamped <= 0) {
        return idx >= 0 ? prev.filter((_, i) => i !== idx) : prev;
      }
      if (idx >= 0) {
        return prev.map((b, i) => (i === idx ? { ...b, wager: clamped } : b));
      }
      return [...prev, { id: Math.random(), type, numbers: sortedNums, wager: clamped, label }];
    });
  };

  const handleDirectRouletteBetBlur = (type, numbers, label) => {
    if (rouletteSpinning) return;
    const key = getRouletteBetKey(type, label);
    const sortedNums = [...numbers].sort((a, b) => String(a).localeCompare(String(b)));
    const existing = rouletteBets.find((b) => b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)));
    const raw = parseBetInput(rouletteInputTexts[key] ?? (existing ? existing.wager : 0));
    const otherTotal = rouletteBets.reduce((s, b) => s + b.wager, 0) - (existing ? existing.wager : 0);
    const adjusted = adjustBetToConstraints(raw, {
      minBet: currentRouletteTier.chips[0],
      maxBet: getRouletteMaxBet(type),
      step: currentRouletteTier.chips[0],
      maxBankroll: Math.max(0, bankroll - otherTotal),
    });

    setRouletteBets((prev) => {
      const idx = prev.findIndex((b) => b.type === type && (b.label === label || JSON.stringify(b.numbers) === JSON.stringify(sortedNums)));
      if (adjusted <= 0) {
        return idx >= 0 ? prev.filter((_, i) => i !== idx) : prev;
      }
      if (idx >= 0) {
        return prev.map((b, i) => (i === idx ? { ...b, wager: adjusted } : b));
      }
      return [...prev, { id: Math.random(), type, numbers: sortedNums, wager: adjusted, label }];
    });
    setRouletteInputTexts((prev) => ({ ...prev, [key]: money(adjusted) }));
  };

  const normalizeRouletteBetsBeforeSpin = () => {
    const step = currentRouletteTier.chips[0];
    let rem = bankroll;
    const normalized = [];
    const nextTexts = {};
    rouletteBets.forEach((b) => {
      const adjusted = adjustBetToConstraints(b.wager, {
        minBet: step,
        maxBet: getRouletteMaxBet(b.type),
        step,
        maxBankroll: rem,
      });
      if (adjusted > 0) {
        normalized.push({ ...b, wager: adjusted });
        nextTexts[getRouletteBetKey(b.type, b.label)] = String(adjusted);
        rem = Math.max(0, rem - adjusted);
      }
    });
    setRouletteBets(normalized);
    setRouletteInputTexts(nextTexts);
    return normalized;
  };

  const handleClearRouletteBets = () => {
    if (rouletteSpinning) return;
    setRouletteError('');
    setRouletteBets([]);
    setRouletteInputTexts({});
  };

  const handleRebetRoulette = () => {
    if (rouletteSpinning) return;
    setRouletteError('');
    const totalLast = lastRouletteBets.reduce((s, b) => s + b.wager, 0);
    if (totalLast <= 0 || totalLast > bankroll) return;
    const cloned = JSON.parse(JSON.stringify(lastRouletteBets));
    setRouletteBets(cloned);
    syncRouletteInputsFromBets(cloned);
  };

  const handleSpinRoulette = () => {
    if (rouletteSpinning) return;
    setRouletteError('');

    if (isMultiplayer) {
      if (mpStage === 'wager') {
        const normalizedBets = normalizeRouletteBetsBeforeSpin();
        const totalWager = normalizedBets.reduce((s, b) => s + b.wager, 0);
        if (totalWager < currentRouletteTier.minBet) {
          setRouletteError(`Minimum total wager for this table tier is ${money(currentRouletteTier.minBet)}.`);
          return;
        }
        if (totalWager > bankroll) {
          setRouletteError('Total wagers exceed bankroll.');
          return;
        }

        const currentBettor = currentMpBettor;
        const updatedWagersMap = {
          ...mpWagersPerPlayer,
          [currentBettor.id]: [...normalizedBets],
        };
        setMpWagersPerPlayer(updatedWagersMap);

        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId) {
              const updatedPlayers = (s.players || []).map((p) => {
                if (p.id === currentBettor.id) {
                  return { ...p, bankroll: Math.round(p.bankroll - totalWager) };
                }
                return p;
              });
              return { ...s, players: updatedPlayers };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });

        if (mpCurrentBetIndex < activeBettors.length - 1) {
          setMpCurrentBetIndex((prev) => prev + 1);
          setRouletteBets([]);
          setRouletteInputTexts({});
          return;
        }

        setMpStage('reveal');
        setRouletteBets([]);
        setRouletteInputTexts({});
        return;
      }

      if (mpStage === 'reveal') {
        setRouletteSpinning(true);
        setWinningNumber(null);
        setRouletteResultBanner(null);

        const activeNumbers = activeRouletteWheelNumbers;
        const totalPockets = activeNumbers.length;
        const randomIndex = Math.floor(Math.random() * totalPockets);
        const winningNum = activeNumbers[randomIndex];

        const pocketAngle = 360 / totalPockets;
        const targetMod = ((totalPockets - randomIndex) % totalPockets) * pocketAngle;
        const currentMod = wheelAngle % 360;
        let diff = targetMod - currentMod;
        if (diff < 0) diff += 360;

        const nextAngle = wheelAngle + 5 * 360 + diff;
        setWheelAngle(nextAngle);

        setTimeout(() => {
          setWinningNumber(winningNum);
          setRouletteSpinning(false);
          setRouletteHistory((prev) => [winningNum, ...prev].slice(0, 18));

          const roundResultsList = activeBettors.map((p) => {
            const pBets = mpWagersPerPlayer[p.id] || [];
            const playerWagerTotal = pBets.reduce((s, b) => s + b.wager, 0);
            let totalPayout = 0;

            pBets.forEach((b) => {
              if (b.numbers.map(String).includes(String(winningNum))) {
                let multiplier = 0;
                if (b.type === 'straight') multiplier = rouletteVariant === 'triple' ? 32 : 35;
                else if (b.type === 'green') multiplier = 11;
                else if (b.type === 'split') multiplier = 17;
                else if (b.type === 'street' || b.type === 'trio') multiplier = 11;
                else if (b.type === 'corner' || b.type === 'first4') multiplier = 8;
                else if (b.type === 'basket') multiplier = 6;
                else if (b.type === 'sixline') multiplier = 5;
                else if (b.type === 'dozen' || b.type === 'column') multiplier = 2;
                else if (b.type === 'evenmoney') multiplier = 1;

                totalPayout += rouletteWinAmount(b.wager, multiplier, isAdvantage, currentRouletteTier.chips[0]);
              }
            });

            const netWin = Math.round(totalPayout - playerWagerTotal);
            return {
              playerId: p.id,
              playerName: p.name,
              totalBet: playerWagerTotal,
              totalPayout,
              mainPlaced: playerWagerTotal,
              mainReturns: totalPayout,
              mainNet: netWin,
              sidePlaced: 0,
              sideReturns: 0,
              sideNet: 0,
              netProfit: netWin,
              summaryText: netWin > 0 ? `+${money(netWin)}` : netWin < 0 ? `-${money(Math.abs(netWin))}` : '0',
            };
          });

          updateMpRoundSettlement(roundResultsList);
        }, ROULETTE_SPIN_SETTLE_MS);
        return;
      }
    }

    const normalizedBets = normalizeRouletteBetsBeforeSpin();
    const totalWager = normalizedBets.reduce((s, b) => s + b.wager, 0);
    if (totalWager < currentRouletteTier.minBet) {
      setRouletteError(`Minimum total wager for this table tier is ${money(currentRouletteTier.minBet)}.`);
      return;
    }
    if (totalWager > bankroll) {
      setRouletteError('Total wagers exceed bankroll.');
      return;
    }

    setRouletteSpinning(true);
    setWinningNumber(null);
    setRouletteResultBanner(null);
    setLastRouletteBets(JSON.parse(JSON.stringify(normalizedBets)));

    const activeNumbers = activeRouletteWheelNumbers;
    const totalPockets = activeNumbers.length;
    const randomIndex = Math.floor(Math.random() * totalPockets);
    const winningNum = activeNumbers[randomIndex];

    const pocketAngle = 360 / totalPockets;
    const targetMod = ((totalPockets - randomIndex) % totalPockets) * pocketAngle;
    const currentMod = wheelAngle % 360;
    let diff = targetMod - currentMod;
    if (diff < 0) diff += 360;

    const nextAngle = wheelAngle + 5 * 360 + diff;
    setWheelAngle(nextAngle);

    setTimeout(() => {
      setWinningNumber(winningNum);
      setRouletteSpinning(false);

      let totalPayout = 0;

      normalizedBets.forEach((b) => {
        if (b.numbers.map(String).includes(String(winningNum))) {
          let multiplier = 0;
          if (b.type === 'straight') multiplier = rouletteVariant === 'triple' ? 32 : 35;
          else if (b.type === 'green') multiplier = 11;
          else if (b.type === 'split') multiplier = 17;
          else if (b.type === 'street' || b.type === 'trio') multiplier = 11;
          else if (b.type === 'corner' || b.type === 'first4') multiplier = 8;
          else if (b.type === 'basket') multiplier = 6;
          else if (b.type === 'sixline') multiplier = 5;
          else if (b.type === 'dozen' || b.type === 'column') multiplier = 2;
          else if (b.type === 'evenmoney') multiplier = 1;

          const winAmount = rouletteWinAmount(b.wager, multiplier, isAdvantage, currentRouletteTier.chips[0]);
          totalPayout += winAmount;
        }
      });

      const netWin = Math.round(totalPayout - totalWager);
      const newBal = Math.round(bankroll + netWin);
      recordChallenge(recordRouletteSpin, {
        number: winningNum,
        straightBets: normalizedBets.filter((b) => b.type === 'straight').flatMap((b) => b.numbers),
      });
      updateSessionStats(netWin, newBal, {
        checkBust: true,
        incrementRound: true,
        mainNetDelta: netWin,
        sideNetDelta: 0,
        gameKey: 'roulette',
      });
      setRouletteHistory((prev) => [winningNum, ...prev].slice(0, 18));

      if (netWin > 0) {
        setRouletteResultBanner({ type: 'win', text: `Winning Number: ${winningNum} (${isRedNumber(winningNum) ? 'Red' : (winningNum === 0 || winningNum === '00' || winningNum === '000') ? 'Green' : 'Black'}) — You Won +${money(netWin)}!` });
      } else if (totalPayout > 0) {
        setRouletteResultBanner({ type: 'push', text: `Winning Number: ${winningNum} — Returned ${money(totalPayout)}` });
      } else {
        setRouletteResultBanner({ type: 'loss', text: `Winning Number: ${winningNum} — No Hits (-${money(totalWager)})` });
      }
    }, ROULETTE_SPIN_SETTLE_MS);
  };

  // ==========================================
  // BACCARAT HANDLERS & SUSPENSEFUL DEALING
  // ==========================================
  const getOtherBaccaratMainSum = (side, main = baccaratMainBets) => {
    if (side === 'player') return main.tie || 0;
    if (side === 'banker') return main.tie || 0;
    return (main.player || 0) + (main.banker || 0);
  };

  const applyBaccaratMainUpdate = (side, val, rawText = String(val)) => {
    setBaccaratMainBets((prev) => ({
      player: side === 'player' ? val : side === 'banker' ? 0 : prev.player,
      banker: side === 'banker' ? val : side === 'player' ? 0 : prev.banker,
      tie: side === 'tie' ? val : prev.tie,
    }));
    setBaccaratInputTexts((prev) => ({
      ...prev,
      player: side === 'player' ? rawText : side === 'banker' ? '0' : prev.player,
      banker: side === 'banker' ? rawText : side === 'player' ? '0' : prev.banker,
      tie: side === 'tie' ? rawText : prev.tie,
    }));
  };

  const handleBaccaratMainInputChange = (side, text) => {
    if (baccaratDealing) return;
    const rawVal = parseBetInput(text);
    const totalOthers = getOtherBaccaratMainSum(side) + sumBaccaratSideBets(baccaratSideBets);
    const maxAllowed = Math.min(currentBaccaratTier.maxBet, Math.max(0, bankroll - totalOthers));
    const val = Math.min(rawVal, maxAllowed);
    applyBaccaratMainUpdate(side, val, text);
    setBaccaratError('');
  };

  const handleBaccaratMainInputBlur = (side) => {
    if (baccaratDealing) return;
    const rawVal = parseBetInput(baccaratInputTexts[side]);
    const totalOthers = getOtherBaccaratMainSum(side) + sumBaccaratSideBets(baccaratSideBets);
    const adjusted = adjustBetToConstraints(rawVal, {
      minBet: currentBaccaratTier.minBet,
      maxBet: currentBaccaratTier.maxBet,
      step: currentBaccaratTier.chips[0],
      maxBankroll: Math.max(0, bankroll - totalOthers),
    });
    applyBaccaratMainUpdate(side, adjusted, String(adjusted));
    setBaccaratError('');
  };

  const handleAddBaccaratMainChip = (side, chipVal) => {
    if (baccaratDealing) return;
    const current = baccaratMainBets[side] || 0;
    const next = current + chipVal;
    if (next > currentBaccaratTier.maxBet) return;
    const totalOthers = getOtherBaccaratMainSum(side) + sumBaccaratSideBets(baccaratSideBets);
    if (totalOthers + next > bankroll) return;
    applyBaccaratMainUpdate(side, next, String(next));
    setBaccaratError('');
  };

  const handleMaxBaccaratMain = (side) => {
    if (baccaratDealing) return;
    const totalOthers = getOtherBaccaratMainSum(side) + sumBaccaratSideBets(baccaratSideBets);
    const available = Math.max(0, bankroll - totalOthers);
    const maxVal = adjustBetToConstraints(Math.min(currentBaccaratTier.maxBet, available), {
      minBet: currentBaccaratTier.minBet,
      maxBet: currentBaccaratTier.maxBet,
      step: currentBaccaratTier.chips[0],
      maxBankroll: available,
    });
    applyBaccaratMainUpdate(side, maxVal, String(maxVal));
    setBaccaratError('');
  };

  const handleClearSingleBaccaratBet = (side) => {
    if (baccaratDealing) return;
    setBaccaratMainBets((prev) => ({ ...prev, [side]: 0 }));
    setBaccaratInputTexts((prev) => ({ ...prev, [side]: '0' }));
    setBaccaratError('');
  };

  const handleClickBaccaratMainSpot = (side) => {
    if (baccaratDealing) return;
    if (baccaratSelectedChip === 'clear') {
      handleClearSingleBaccaratBet(side);
      return;
    }
    if (baccaratSelectedChip === 'max') {
      handleMaxBaccaratMain(side);
      return;
    }
    handleAddBaccaratMainChip(side, baccaratSelectedChip);
  };

  // Unified Side Bet Handlers (5 Treasures, Pairs, Dragon Bonus)
  const getTotalOtherBaccaratForSide = (sideKey) => {
    const mainSum = (baccaratMainBets.player || 0) + (baccaratMainBets.banker || 0) + (baccaratMainBets.tie || 0);
    const sideSum = sumBaccaratSideBets(baccaratSideBets) - (baccaratSideBets[sideKey] || 0);
    return mainSum + sideSum;
  };

  const handleClearBaccaratSideSpot = (sideKey) => {
    if (baccaratDealing) return;
    setBaccaratSideBets((prev) => ({ ...prev, [sideKey]: 0 }));
    setBaccaratInputTexts((prev) => ({ ...prev, [sideKey]: '0' }));
    setBaccaratError('');
  };

  const handleBaccaratSideInputChange = (sideKey, text) => {
    if (baccaratDealing) return;
    const rawVal = parseBetInput(text);
    const spotMax = getBaccaratSideBetMax(sideKey, currentBaccaratTier);
    const totalOthers = getTotalOtherBaccaratForSide(sideKey);
    const maxAllowed = Math.min(spotMax, Math.max(0, bankroll - totalOthers));
    const val = Math.min(rawVal, maxAllowed);
    setBaccaratSideBets((prev) => ({ ...prev, [sideKey]: val }));
    setBaccaratInputTexts((prev) => ({ ...prev, [sideKey]: text }));
    setBaccaratError('');
  };

  const handleBaccaratSideInputBlur = (sideKey) => {
    if (baccaratDealing) return;
    const step = currentBaccaratTier.chips[0];
    const spotMax = getBaccaratSideBetMax(sideKey, currentBaccaratTier);
    const totalOthers = getTotalOtherBaccaratForSide(sideKey);
    const adjusted = adjustBetToConstraints(parseBetInput(baccaratInputTexts[sideKey]), {
      minBet: step,
      maxBet: spotMax,
      step,
      maxBankroll: Math.max(0, bankroll - totalOthers),
    });
    setBaccaratSideBets((prev) => ({ ...prev, [sideKey]: adjusted }));
    setBaccaratInputTexts((prev) => ({ ...prev, [sideKey]: money(adjusted) }));
    setBaccaratError('');
  };

  const handleAddBaccaratSideChip = (sideKey, chipVal) => {
    if (baccaratDealing) return;
    const spotMax = getBaccaratSideBetMax(sideKey, currentBaccaratTier);
    const next = (baccaratSideBets[sideKey] || 0) + chipVal;
    if (next > spotMax) {
      setBaccaratError(`${BACCARAT_SIDE_BET_LABELS[sideKey] || 'Side bet'} max bet is ${money(spotMax)}.`);
      return;
    }
    const totalOthers = getTotalOtherBaccaratForSide(sideKey);
    if (totalOthers + next > bankroll) return;
    setBaccaratSideBets((prev) => ({ ...prev, [sideKey]: next }));
    setBaccaratInputTexts((prev) => ({ ...prev, [sideKey]: money(next) }));
    setBaccaratError('');
  };

  const handleMaxBaccaratSide = (sideKey) => {
    if (baccaratDealing) return;
    const step = currentBaccaratTier.chips[0];
    const spotMax = getBaccaratSideBetMax(sideKey, currentBaccaratTier);
    const totalOthers = getTotalOtherBaccaratForSide(sideKey);
    const available = Math.max(0, bankroll - totalOthers);
    const maxVal = adjustBetToConstraints(Math.min(spotMax, available), {
      minBet: step,
      maxBet: spotMax,
      step,
      maxBankroll: available,
    });
    setBaccaratSideBets((prev) => ({ ...prev, [sideKey]: maxVal }));
    setBaccaratInputTexts((prev) => ({ ...prev, [sideKey]: money(maxVal) }));
    setBaccaratError('');
  };

  const handleClickBaccaratSideSpot = (sideKey) => {
    if (baccaratDealing) return;
    if (baccaratSelectedChip === 'clear') {
      handleClearBaccaratSideSpot(sideKey);
      return;
    }
    if (baccaratSelectedChip === 'max') {
      handleMaxBaccaratSide(sideKey);
      return;
    }
    handleAddBaccaratSideChip(sideKey, baccaratSelectedChip);
  };

  const handleClearAllBaccaratBets = () => {
    if (baccaratDealing) return;
    setBaccaratMainBets({ player: 0, banker: 0, tie: 0 });
    setBaccaratSideBets(createEmptyBaccaratSideBets());
    setBaccaratInputTexts(createEmptyBaccaratInputTexts());
    setBaccaratError('');
  };

  const handleRebetBaccarat = () => {
    if (baccaratDealing) return;
    const clampedMain = {
      player: Math.min(baccaratLastMainBets.player || 0, currentBaccaratTier.maxBet),
      banker: Math.min(baccaratLastMainBets.banker || 0, currentBaccaratTier.maxBet),
      tie: Math.min(baccaratLastMainBets.tie || 0, currentBaccaratTier.maxBet),
    };
    const clampedSide = createEmptyBaccaratSideBets();
    BACCARAT_SIDE_BET_KEYS.forEach((k) => {
      clampedSide[k] = Math.min(baccaratLastSideBets[k] || 0, getBaccaratSideBetMax(k, currentBaccaratTier));
    });
    const lastMain = clampedMain.player + clampedMain.banker + clampedMain.tie;
    const lastSide = sumBaccaratSideBets(clampedSide);
    const totalLast = lastMain + lastSide;
    if (totalLast <= 0 || totalLast > bankroll) return;
    setBaccaratMainBets(clampedMain);
    setBaccaratSideBets(clampedSide);
    const nextInputs = {
      ...createEmptyBaccaratInputTexts(),
      player: String(clampedMain.player),
      banker: String(clampedMain.banker),
      tie: String(clampedMain.tie),
    };
    BACCARAT_SIDE_BET_KEYS.forEach((k) => {
      nextInputs[k] = String(clampedSide[k] || 0);
    });
    setBaccaratInputTexts(nextInputs);
    setBaccaratError('');
  };

  const normalizeBaccaratBetsBeforeDeal = () => {
    const step = currentBaccaratTier.chips[0];
    let rem = bankroll;
    const normMain = { player: 0, banker: 0, tie: 0 };

    const activePB = (baccaratMainBets.player || 0) > 0 ? 'player' : (baccaratMainBets.banker || 0) > 0 ? 'banker' : null;
    if (activePB) {
      const val = adjustBetToConstraints(baccaratMainBets[activePB], {
        minBet: currentBaccaratTier.minBet,
        maxBet: currentBaccaratTier.maxBet,
        step,
        maxBankroll: rem,
      });
      normMain[activePB] = val;
      rem = Math.max(0, rem - val);
    }
    if ((baccaratMainBets.tie || 0) > 0) {
      const val = adjustBetToConstraints(baccaratMainBets.tie, {
        minBet: currentBaccaratTier.minBet,
        maxBet: currentBaccaratTier.maxBet,
        step,
        maxBankroll: rem,
      });
      normMain.tie = val;
      rem = Math.max(0, rem - val);
    }

    const normSide = createEmptyBaccaratSideBets();
    const nextInputs = {
      ...createEmptyBaccaratInputTexts(),
      player: String(normMain.player),
      banker: String(normMain.banker),
      tie: String(normMain.tie),
    };
    BACCARAT_SIDE_BET_KEYS.forEach((key) => {
      const spotMax = getBaccaratSideBetMax(key, currentBaccaratTier);
      const w = adjustBetToConstraints(baccaratSideBets[key] || 0, {
        minBet: step,
        maxBet: spotMax,
        step,
        maxBankroll: rem,
      });
      normSide[key] = w;
      nextInputs[key] = String(w);
      rem = Math.max(0, rem - w);
    });

    setBaccaratMainBets(normMain);
    setBaccaratSideBets(normSide);
    setBaccaratInputTexts(nextInputs);

    return { normMain, normSide };
  };

  // Suspenseful multi-step Deal sequence
  const handleDealBaccarat = () => {
    if (baccaratDealing) return;

    let normMain = { ...baccaratMainBets };
    let normSide = { ...baccaratSideBets };

    if (!isMultiplayer || mpStage === 'wager') {
      const normalized = normalizeBaccaratBetsBeforeDeal();
      normMain = normalized.normMain;
      normSide = normalized.normSide;
    }
    const totalMain = (normMain.player || 0) + (normMain.banker || 0) + (normMain.tie || 0);
    const totalSide = sumBaccaratSideBets(normSide);
    const totalAllBets = totalMain + totalSide;

    if (isMultiplayer) {
      if (mpStage === 'wager') {
        if (totalMain < currentBaccaratTier.minBet) {
          setBaccaratError(`At least one main bet (Player, Banker, or Tie) must meet table minimum ${money(currentBaccaratTier.minBet)}`);
          return;
        }

        if (totalAllBets > bankroll) {
          setBaccaratError('Total wagers exceed your bankroll.');
          return;
        }

        setBaccaratError('');
        const currentBettor = currentMpBettor;
        const updatedWagersMap = {
          ...mpWagersPerPlayer,
          [currentBettor.id]: {
            mainBets: { ...normMain },
            sideBets: { ...normSide },
            totalAllBets,
          },
        };
        setMpWagersPerPlayer(updatedWagersMap);

        setSessions((prev) => {
          const updated = prev.map((s) => {
            if (s.id === activeSessionId) {
              const updatedPlayers = (s.players || []).map((p) => {
                if (p.id === currentBettor.id) {
                  return { ...p, bankroll: Math.round(p.bankroll - totalAllBets) };
                }
                return p;
              });
              return { ...s, players: updatedPlayers };
            }
            return s;
          });
          persistCasinoSessions(updated, activeSessionId);
          return updated;
        });

        if (mpCurrentBetIndex < activeBettors.length - 1) {
          setMpCurrentBetIndex((prev) => prev + 1);
          setBaccaratMainBets({ player: 0, banker: 0, tie: 0 });
          setBaccaratSideBets(createEmptyBaccaratSideBets());
          setBaccaratInputTexts(createEmptyBaccaratInputTexts());
          return;
        }

        setMpStage('reveal');
        return;
      }
    }

    if (!isMultiplayer) {
      if (totalMain < currentBaccaratTier.minBet) {
        setBaccaratError(`At least one main bet (Player, Banker, or Tie) must meet table minimum ${money(currentBaccaratTier.minBet)}`);
        return;
      }

      if (totalAllBets > bankroll) {
        setBaccaratError('Total wagers exceed your bankroll.');
        return;
      }
      setBaccaratLastMainBets({ ...normMain });
      setBaccaratLastSideBets({ ...normSide });
    }

    setBaccaratDealing(true);
    setBaccaratError('');
    setBaccaratResultBanner(null);
    setBaccaratSideResults({});

    // Step 1: Draw initial 4 cards (Player 1, Banker 1, Player 2, Banker 2)
    const p1 = drawBaccaratCard();
    const b1 = drawBaccaratCard();
    const p2 = drawBaccaratCard();
    const b2 = drawBaccaratCard();

    const pInit = (baccaratCardValue(p1.rank) + baccaratCardValue(p2.rank)) % 10;
    const bInit = (baccaratCardValue(b1.rank) + baccaratCardValue(b2.rank)) % 10;
    const isNatural = pInit >= 8 || bInit >= 8;

    let pCards = [p1, p2];
    let bCards = [b1, b2];

    setBaccaratHandState({
      playerCards: pCards,
      bankerCards: bCards,
      pFinal: pInit,
      bFinal: bInit,
      isNatural,
      winner: null,
      resolved: false,
    });
    setBaccaratDealingStageText('Dealing initial 2 cards...');

    // Function to finalize round
    const finalizeBaccarat = (finalPCards, finalBCards) => {
      const roundEval = evaluateBaccaratRound({
        finalPCards,
        finalBCards,
        mainBets: normMain,
        sideBets: normSide,
        isAdvantage,
        isUnfair,
        isRigged,
      });
      const { pFinal, bFinal, winner, pPair2, bPair2, mainReturns, sideReturns, sideResults } = roundEval;

      if (isMultiplayer) {
        const roundResultsList = activeBettors.map((p) => {
          const pData = mpWagersPerPlayer[p.id];
          if (!pData) return { playerId: p.id, playerName: p.name, totalBet: 0, totalPayout: 0, mainPlaced: 0, mainReturns: 0, mainNet: 0, sidePlaced: 0, sideReturns: 0, sideNet: 0, netProfit: 0, summaryText: 'No bets' };

          const pMain = pData.mainBets || { player: 0, banker: 0, tie: 0 };
          const pSide = pData.sideBets || createEmptyBaccaratSideBets();
          const mainPlaced = (pMain.player || 0) + (pMain.banker || 0) + (pMain.tie || 0);
          const sidePlaced = sumBaccaratSideBets(pSide);
          const pTotalBet = pData.totalAllBets;

          const playerEval = evaluateBaccaratRound({
            finalPCards,
            finalBCards,
            mainBets: pMain,
            sideBets: pSide,
            isAdvantage,
            isUnfair,
            isRigged,
          });

          const totalPayout = Math.round(playerEval.mainReturns + playerEval.sideReturns);
          const mainNet = Math.round(playerEval.mainReturns - mainPlaced);
          const sideNet = Math.round(playerEval.sideReturns - sidePlaced);
          const netProfit = Math.round(totalPayout - pTotalBet);
          return {
            playerId: p.id,
            playerName: p.name,
            totalBet: pTotalBet,
            totalPayout,
            mainPlaced,
            mainReturns: playerEval.mainReturns,
            mainNet,
            sidePlaced,
            sideReturns: playerEval.sideReturns,
            sideNet,
            netProfit,
            summaryText: netProfit > 0 ? `+${money(netProfit)}` : netProfit < 0 ? `-${money(Math.abs(netProfit))}` : '0',
          };
        });

        setBaccaratHandState({
          playerCards: finalPCards,
          bankerCards: finalBCards,
          pFinal,
          bFinal,
          isNatural,
          winner,
          resolved: true,
        });
        setBaccaratDealingStageText('');
        setBaccaratDealing(false);
        updateMpRoundSettlement(roundResultsList);
        return;
      }

      const sidePlaced = sumBaccaratSideBets(normSide);
      const totalPayout = Math.round(mainReturns + sideReturns);
      const mainNetDelta = Math.round(mainReturns - totalMain);
      const sideNetDelta = Math.round(sideReturns - sidePlaced);
      const netProfit = Math.round(totalPayout - totalAllBets);
      const newBal = Math.round(bankroll + netProfit);
      updateSessionStats(netProfit, newBal, {
        checkBust: true,
        incrementRound: true,
        mainNetDelta,
        sideNetDelta,
        gameKey: 'baccarat',
      });

      setBaccaratSideResults(sideResults);

      // CHALLENGES: winning main-bet totals and how many cards made them
      {
        const winners = [];
        if (winner === 'player' && (normMain.player || 0) > 0) winners.push({ total: pFinal, cards: finalPCards.length });
        if (winner === 'banker' && (normMain.banker || 0) > 0) winners.push({ total: bFinal, cards: finalBCards.length });
        recordChallenge(recordBaccaratRound, { winners });
      }

      // Roadmap update
      setBaccaratRoadmap((prev) => [
        ...prev.slice(-30),
        { winner, pFinal, bFinal, isNatural, isPair: pPair2 || bPair2 },
      ]);

      const winnerText = winner === 'player' ? 'Player Wins!' : winner === 'banker' ? 'Banker Wins!' : 'Tie!';
      const netStr = netProfit > 0 ? `+${money(netProfit)}` : netProfit < 0 ? `-${money(Math.abs(netProfit))}` : '0';

      setBaccaratResultBanner({
        type: netProfit > 0 ? 'win' : netProfit < 0 ? 'loss' : 'push',
        text: `${winnerText} (Player ${pFinal} vs Banker ${bFinal}${isNatural ? ' · Natural' : ''}) · Net: ${netStr}`,
      });

      setBaccaratHandState({
        playerCards: finalPCards,
        bankerCards: finalBCards,
        pFinal,
        bFinal,
        isNatural,
        winner,
        resolved: true,
      });
      setBaccaratDealingStageText('');
      setBaccaratDealing(false);
    };

    // Suspense sequence timer
    setTimeout(() => {
      if (isNatural) {
        // Natural! Stand immediately.
        setBaccaratDealingStageText('Natural 8 or 9! Hand stands immediately.');
        setTimeout(() => finalizeBaccarat(pCards, bCards), 600);
        return;
      }

      // Check Player Draw
      let p3 = /** @type {any} */ (null);
      if (pInit <= 5) {
        setBaccaratDealingStageText(`Player total is ${pInit} (<= 5). Drawing 3rd card...`);
        setTimeout(() => {
          p3 = drawBaccaratCard();
          pCards = [...pCards, p3];
          const updatedPTotal = baccaratHandTotal(pCards);

          setBaccaratHandState((prev) => ({
            ...prev,
            playerCards: pCards,
            pFinal: updatedPTotal,
          }));

          // Now Check Banker Draw
          setTimeout(() => {
            const p3Val = baccaratCardValue(p3.rank);
            let bDraws = false;
            if (bInit <= 2) bDraws = true;
            else if (bInit === 3) bDraws = p3Val !== 8;
            else if (bInit === 4) bDraws = [2, 3, 4, 5, 6, 7].includes(p3Val);
            else if (bInit === 5) bDraws = [4, 5, 6, 7].includes(p3Val);
            else if (bInit === 6) bDraws = [6, 7].includes(p3Val);
            else bDraws = false;

            if (bDraws) {
              setBaccaratDealingStageText(`Banker draws 3rd card against Player's 3rd card (${p3.rank})...`);
              setTimeout(() => {
                const b3 = drawBaccaratCard();
                bCards = [...bCards, b3];
                const updatedBTotal = baccaratHandTotal(bCards);
                setBaccaratHandState((prev) => ({
                  ...prev,
                  bankerCards: bCards,
                  bFinal: updatedBTotal,
                }));
                setTimeout(() => finalizeBaccarat(pCards, bCards), 300);
              }, 320);
            } else {
              setBaccaratDealingStageText(`Banker stands on ${bInit}.`);
              setTimeout(() => finalizeBaccarat(pCards, bCards), 300);
            }
          }, 320);
        }, 320);
      } else {
        // Player stands on 6 or 7
        setBaccaratDealingStageText(`Player stands on ${pInit}.`);
        setTimeout(() => {
          if (bInit <= 5) {
            setBaccaratDealingStageText(`Banker total is ${bInit} (<= 5). Drawing 3rd card...`);
            setTimeout(() => {
              const b3 = drawBaccaratCard();
              bCards = [...bCards, b3];
              const updatedBTotal = baccaratHandTotal(bCards);
              setBaccaratHandState((prev) => ({
                ...prev,
                bankerCards: bCards,
                bFinal: updatedBTotal,
              }));
              setTimeout(() => finalizeBaccarat(pCards, bCards), 300);
            }, 320);
          } else {
            setBaccaratDealingStageText(`Banker stands on ${bInit}.`);
            setTimeout(() => finalizeBaccarat(pCards, bCards), 300);
          }
        }, 320);
      }
    }, 400);
  };

  // ==========================================
  // SESSION CREATION & MANAGEMENT
  // ==========================================
  const handleCreateSession = () => {
    let newSession;
    if (sessionCreateTab === 'friends') {
      const startBal = parseBetInput(friendsStartingBankroll) || 1000;
      const validNames = friendNamesList.map((n, i) => n.trim() || `Player ${i + 1}`);
      const players = validNames.map((name, i) => ({
        id: 'p_' + Date.now() + '_' + i,
        name,
        bankroll: startBal,
        initialBankroll: startBal,
        peakBankroll: startBal,
        roundsPlayed: 0,
        biggestWin: 0,
        biggestLoss: 0,
        gameStats: createEmptyGameStats(),
        gameHistory: {},
        chipHistory: [startBal],
        status: 'active',
      }));

      let assignedDealer = 'House';
      if (friendsDealerChoice === 'random') {
        const rIdx = Math.floor(Math.random() * players.length);
        assignedDealer = players[rIdx].name;
      } else if (friendsDealerChoice !== 'system') {
        assignedDealer = friendsDealerChoice;
      }

      const name = newSessionNameInput.trim() || 'Casino Night';
      const totalGroupStart = startBal * players.length;
      newSession = {
        id: 'session_' + Date.now(),
        name,
        mode: 'friends',
        bankroll: totalGroupStart,
        initialBankroll: totalGroupStart,
        peakBankroll: totalGroupStart,
        status: 'active',
        startingBankroll: startBal,
        dealerChoice: friendsDealerChoice,
        assignedDealer,
        dealerIsHouse: friendsDealerIsHouse,
        players,
        roundsPlayed: 0,
        gameStats: createEmptyGameStats(),
        gameHistory: {},
        chipHistory: [startBal * players.length],
        houseRulesMode: 'fair',
        lastGame: activeGame,
        createdAt: Date.now(),
        lastPlayed: Date.now(),
      };
    } else {
      const name = newSessionNameInput.trim() || `Session ${sessions.length + 1}`;
      newSession = {
        id: 'session_' + Date.now(),
        name,
        mode: 'single',
        bankroll: DEFAULT_STARTING_BANKROLL,
        initialBankroll: DEFAULT_STARTING_BANKROLL,
        peakBankroll: DEFAULT_STARTING_BANKROLL,
        status: 'active',
        biggestWin: 0,
        biggestLoss: 0,
        roundsPlayed: 0,
        gameStats: createEmptyGameStats(),
        gameHistory: {},
        chipHistory: [DEFAULT_STARTING_BANKROLL],
        houseRulesMode: 'fair',
        lastGame: activeGame,
        createdAt: Date.now(),
        lastPlayed: Date.now(),
      };
    }

    const updated = [...sessions, newSession];
    setSessions(updated);
    setActiveSessionId(newSession.id);
    setNewSessionNameInput('');
    setMpStage('wager');
    setMpCurrentBetIndex(0);
    setMpCurrentActionIndex(0);
    setMpWagersPerPlayer({});
    setMpRoundResults([]);
    persistCasinoSessions(updated, newSession.id);
    try {
      localStorage.setItem(ACTIVE_SESSION_KEY, newSession.id);
    } catch (_) {}
    return newSession;
  };

  // START CHALLENGE — each challenge is played on its own isolated bankroll
  const challengeSessionsById = {};
  for (const s of sessions) {
    if (s.challengeId) challengeSessionsById[s.challengeId] = s.bankroll;
  }

  const startChallengePlay = (item) => {
    const startBal = item.bankrollUnits * CHALLENGE_UNIT;
    const existing = sessions.find((s) => s.challengeId === item.id);
    const isLive = Boolean(existing && existing.bankroll > 0 && existing.status !== 'completed');
    const freshRun = (base) => ({
      ...base,
      bankroll: startBal,
      initialBankroll: startBal,
      peakBankroll: startBal,
      status: 'active',
      completedAt: null,
      biggestWin: 0,
      biggestLoss: 0,
      roundsPlayed: 0,
      gameStats: createEmptyGameStats(),
      gameHistory: {},
      chipHistory: [startBal],
      lastGame: item.gameKey,
      lastPlayed: Date.now(),
    });

    let target;
    let nextSessions;
    if (existing) {
      target = isLive ? existing : freshRun(existing);
      if (!isLive) {
        // The busted run ended the challenge, so its progress starts over.
        challengeStateRef.current = resetChallengeGame(challengeStateRef.current, item.gameKey);
        saveChallengeState(challengeStateRef.current);
      }
      nextSessions = sessions.map((s) => (s.id === existing.id ? target : s));
    } else {
      target = freshRun({
        id: 'challenge_' + Date.now(),
        name: `Challenge · ${item.name}`,
        mode: 'single',
        challengeId: item.id,
        challengeGame: item.gameKey,
        houseRulesMode: 'fair',
        createdAt: Date.now(),
      });
      nextSessions = [...sessions, target];
    }

    if (!isLive || !existing) {
      challengeStateRef.current = noteChallengeStart(challengeStateRef.current, item.id);
      saveChallengeState(challengeStateRef.current);
    }
    setSessions(nextSessions);
    setActiveSessionId(target.id);
    persistCasinoSessions(nextSessions, target.id);
    try {
      localStorage.setItem(ACTIVE_SESSION_KEY, target.id);
    } catch {
      /* storage unavailable */
    }
    setShowChallengesPanel(false);
    setShowSessionModal(false);
    setShowGameSelector(false);
    setShowTableGamesMenu(false);
    setShowOtherGamesMenu(false);
    setActiveGame(item.gameKey);
  };

  const handleSelectSessionAndProceed = (sessionId) => {
    handleSwitchSession(sessionId);
    setShowSessionModal(false);
    setShowGameSelector(true);
  };

  const handleCreateSessionAndProceed = () => {
    const s = handleCreateSession();
    setShowSessionModal(false);
    setShowGameSelector(true);
    return s;
  };

  const handleSwitchSession = (id) => {
    setActiveSessionId(id);
    try {
      localStorage.setItem(ACTIVE_SESSION_KEY, id);
    } catch (_) {}
  };

  const handleDeleteSession = (id) => {
    if (sessions.length <= 1) return;
    const filtered = deleteStoredCasinoSession(id);
    setSessions(filtered);
    if (activeSessionId === id && filtered[0]) {
      setActiveSessionId(filtered[0].id);
      try {
        localStorage.setItem(ACTIVE_SESSION_KEY, filtered[0].id);
      } catch (_) {}
    }
  };

  const handleSaveRenameSession = (id) => {
    if (!editingSessionName.trim()) return;
    setSessions((prev) => {
      const updated = prev.map((s) => (s.id === id ? { ...s, name: editingSessionName.trim() } : s));
      persistCasinoSessions(updated, id);
      return updated;
    });
    setEditingSessionId(null);
  };

  const totalMainWager = wagers[0] || 0;
  const totalSideWager = (sideWagers[0]?.pairs || 0) + (sideWagers[0]?.twentyOne || 0) + (sideWagers[0]?.sevens || 0) + (sideWagers[0]?.buster || 0) + (sideWagers[0]?.luckyLucky || 0);
  const totalBjWagerPlaced = totalMainWager + totalSideWager;
  const visibleBjSlots = slots.slice(0, 1);

  const totalBaccaratWagers = baccaratMainBets.player + baccaratMainBets.banker + baccaratMainBets.tie +
    sumBaccaratSideBets(baccaratSideBets);

  // ==========================================
  // AUTOPLAY (A key) — one game at a time
  // ==========================================
  const [autoplayGame, setAutoplayGame] = useState(/** @type {string | null} */ (null));
  const autoSpinRouletteRef = useRef(handleSpinRoulette);
  autoSpinRouletteRef.current = handleSpinRoulette;
  const autoRollCrapsRef = useRef(handleRollCraps);
  autoRollCrapsRef.current = handleRollCraps;
  const autoRollSicboRef = useRef(handleRollSicbo);
  autoRollSicboRef.current = handleRollSicbo;
  const autoDealBaccaratRef = useRef(handleDealBaccarat);
  autoDealBaccaratRef.current = handleDealBaccarat;
  const autoTcpPlayRef = useRef(handleTcpPlay);
  autoTcpPlayRef.current = handleTcpPlay;
  const autoTcpFoldRef = useRef(handleTcpFold);
  autoTcpFoldRef.current = handleTcpFold;
  const autoTcpNextRef = useRef(handleNextTcpHand);
  autoTcpNextRef.current = handleNextTcpHand;
  const autoTcpDealRef = useRef(handleDealTcp);
  autoTcpDealRef.current = handleDealTcp;
  const autoTcpRebetRef = useRef(handleRebetTcp);
  autoTcpRebetRef.current = handleRebetTcp;
  const autoPgHouseWayRef = useRef(handleApplyPgHouseWay);
  autoPgHouseWayRef.current = handleApplyPgHouseWay;
  const autoPgSubmitRef = useRef(handleSubmitPgHand);
  autoPgSubmitRef.current = handleSubmitPgHand;
  const autoPgNextRef = useRef(handleNextPgHand);
  autoPgNextRef.current = handleNextPgHand;
  const autoPgDealRef = useRef(handleDealPaiGow);
  autoPgDealRef.current = handleDealPaiGow;
  const autoPgRebetRef = useRef(handleRebetPg);
  autoPgRebetRef.current = handleRebetPg;
  const autoWarDealRef = useRef(handleDealWar);
  autoWarDealRef.current = handleDealWar;
  const autoWarNextRef = useRef(handleNextWarHand);
  autoWarNextRef.current = handleNextWarHand;
  const autoWarRebetRef = useRef(handleRebetWar);
  autoWarRebetRef.current = handleRebetWar;
  const autoWarGoToWarRef = useRef(handleWarGoToWar);
  autoWarGoToWarRef.current = handleWarGoToWar;

  const autoplayWagersPlaced = (gameKey) => {
    if (gameKey === 'roulette') return rouletteBets.reduce((s, b) => s + b.wager, 0) >= currentRouletteTier.minBet;
    if (gameKey === 'craps') return Object.values(crapsBets).reduce((s, v) => s + (v || 0), 0) >= currentCrapsTier.minBet;
    if (gameKey === 'sicbo') return sicboBets.reduce((s, b) => s + b.wager, 0) >= currentSicboTier.minBet;
    if (gameKey === 'baccarat') return baccaratMainBets.player + baccaratMainBets.banker + baccaratMainBets.tie >= currentBaccaratTier.minBet;
    // Bets already on the table are cleared from `bets` once the hand starts, so
    // treat a hand in progress (or a remembered ante) as "wagers placed" too.
    if (gameKey === 'threecard') {
      return (parseBetInput(tcpInputTexts.ante) || 0) > 0 || (tcpBets.ante || 0) > 0 || (tcpLastBets?.ante || 0) > 0 || tcpStage !== 'betting';
    }
    if (gameKey === 'paigow') {
      return (parseBetInput(pgInputTexts.main) || 0) > 0 || (pgBets.main || 0) > 0 || (pgLastBets?.main || 0) > 0 || pgStage !== 'betting';
    }
    if (gameKey === 'casinowar') {
      return (parseBetInput(warInputTexts.main) || 0) > 0 || (warBets.main || 0) > 0 || (warLastBets?.main || 0) > 0 || warStage !== 'betting';
    }
    return false;
  };

  const handleToggleAutoplay = (gameKey) => {
    if (autoplayGame === gameKey) {
      setAutoplayGame(null);
      return;
    }
    if (!['roulette', 'craps', 'sicbo', 'baccarat', 'threecard', 'paigow', 'casinowar'].includes(gameKey)) return;
    if (isMultiplayer) return;
    if (!autoplayWagersPlaced(gameKey)) return;
    setAutoplayGame(gameKey);
    // Kick off the first round right away; later rounds are driven by the effects below.
    window.setTimeout(() => {
      if (gameKey === 'roulette') autoSpinRouletteRef.current();
      else if (gameKey === 'craps') autoRollCrapsRef.current();
      else if (gameKey === 'sicbo') autoRollSicboRef.current();
      else if (gameKey === 'baccarat') autoDealBaccaratRef.current();
      else if (gameKey === 'threecard') autoTcpDealRef.current();
      else if (gameKey === 'paigow') autoPgDealRef.current();
      else if (gameKey === 'casinowar') {
        autoWarRebetRef.current();
        window.setTimeout(() => autoWarDealRef.current(), 260);
      }
    }, 500);
  };

  useEffect(() => {
    setAutoplayGame(null);
  }, [activeGame]);

  // Roulette: rebet the last spin's wagers, then spin again
  useEffect(() => {
    if (autoplayGame !== 'roulette' || isMultiplayer) return;
    if (rouletteSpinning || !rouletteResultBanner) return;
    const last = lastRouletteBets || [];
    const total = last.reduce((s, b) => s + b.wager, 0);
    if (total <= 0) {
      setAutoplayGame(null);
      return;
    }
    const id = window.setTimeout(() => {
      if (total > bankroll) {
        setAutoplayGame(null);
        return;
      }
      const cloned = JSON.parse(JSON.stringify(last));
      setRouletteBets(cloned);
      syncRouletteInputsFromBets(cloned);
      window.setTimeout(() => autoSpinRouletteRef.current(), 280);
    }, 900);
    return () => window.clearTimeout(id);
  }, [autoplayGame, rouletteSpinning, rouletteResultBanner, bankroll, lastRouletteBets]);

  // Craps: after a roll, re-wager the same bets and roll again
  useEffect(() => {
    if (autoplayGame !== 'craps' || isMultiplayer) return;
    if (crapsRolling || !crapsResultBanner) return;
    const last = crapsLastBets || {};
    const total = Object.values(last).reduce((s, v) => s + (v || 0), 0);
    if (total <= 0) {
      setAutoplayGame(null);
      return;
    }
    const id = window.setTimeout(() => {
      if (total > bankroll) {
        setAutoplayGame(null);
        return;
      }
      const normalized = normalizeCrapsBetsMap(last, bankroll);
      setCrapsBets(normalized);
      syncCrapsInputTextsFromBets(normalized);
      window.setTimeout(() => autoRollCrapsRef.current(), 260);
    }, 1100);
    return () => window.clearTimeout(id);
  }, [autoplayGame, crapsRolling, crapsResultBanner, bankroll, crapsLastBets]);

  // Sic Bo: after a roll, re-wager the same bets and roll again
  useEffect(() => {
    if (autoplayGame !== 'sicbo' || isMultiplayer) return;
    if (sicboRolling || !sicboResultBanner) return;
    const last = sicboLastBets || [];
    const total = last.reduce((s, b) => s + b.wager, 0);
    if (total <= 0) {
      setAutoplayGame(null);
      return;
    }
    const id = window.setTimeout(() => {
      if (total > bankroll) {
        setAutoplayGame(null);
        return;
      }
      const cloned = JSON.parse(JSON.stringify(last));
      setSicboBets(cloned);
      syncSicboInputsFromBets(cloned);
      window.setTimeout(() => autoRollSicboRef.current(), 260);
    }, 1100);
    return () => window.clearTimeout(id);
  }, [autoplayGame, sicboRolling, sicboResultBanner, bankroll, sicboLastBets]);

  // Baccarat: every wager is re-bet on the next hand
  useEffect(() => {
    if (autoplayGame !== 'baccarat' || isMultiplayer) return;
    if (baccaratDealing || !baccaratResultBanner) return;
    const totalMain = baccaratMainBets.player + baccaratMainBets.banker + baccaratMainBets.tie;
    if (totalMain < currentBaccaratTier.minBet) {
      setAutoplayGame(null);
      return;
    }
    const id = window.setTimeout(() => autoDealBaccaratRef.current(), 1300);
    return () => window.clearTimeout(id);
  }, [autoplayGame, baccaratDealing, baccaratResultBanner, bankroll, baccaratMainBets, currentBaccaratTier.minBet]);

  // 3 Card Poker: auto-play Q-6-4+, re-bet each hand
  useEffect(() => {
    if (autoplayGame !== 'threecard' || isMultiplayer) return;
    if (tcpDealing) return;
    if (tcpStage === 'decision' && tcpPlayerCards.length === 3) {
      const id = window.setTimeout(() => {
        const ev = evaluate3CardPokerHand(tcpPlayerCards);
        const vals = tcpPlayerCards
          .map((c) => (c.rank === 'A' ? 14 : c.rank === 'K' ? 13 : c.rank === 'Q' ? 12 : c.rank === 'J' ? 11 : Number(c.rank) || 0))
          .sort((a, b) => b - a);
        const meetsQ64 = vals[0] > 12 || (vals[0] === 12 && (vals[1] > 6 || (vals[1] === 6 && vals[2] >= 4)));
        if (ev.category >= 1 || meetsQ64) {
          autoTcpPlayRef.current();
        } else {
          autoTcpFoldRef.current();
        }
      }, 800);
      return () => window.clearTimeout(id);
    }
    if (tcpStage === 'showdown') {
      const id = window.setTimeout(() => {
        autoTcpNextRef.current();
        // Next hand starts with cleared bets: restore the last ante/side bets, then deal.
        window.setTimeout(() => {
          autoTcpRebetRef.current();
          window.setTimeout(() => autoTcpDealRef.current(), 260);
        }, 260);
      }, 1200);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [autoplayGame, tcpDealing, tcpStage, tcpPlayerCards]);

  // Face Up Pai Gow: house-way the hand, then deal the next one
  useEffect(() => {
    if (autoplayGame !== 'paigow' || isMultiplayer) return;
    if (pgDealing) return;
    if (pgStage === 'setting') {
      const id = window.setTimeout(() => {
        autoPgHouseWayRef.current();
        window.setTimeout(() => autoPgSubmitRef.current(), 320);
      }, 700);
      return () => window.clearTimeout(id);
    }
    if (pgStage === 'showdown') {
      const id = window.setTimeout(() => {
        autoPgNextRef.current();
        window.setTimeout(() => {
          autoPgRebetRef.current();
          window.setTimeout(() => autoPgDealRef.current(), 260);
        }, 260);
      }, 1200);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [autoplayGame, pgDealing, pgStage]);

  // Casino War: take the war on a tie and deal the next hand until stopped
  useEffect(() => {
    if (autoplayGame !== 'casinowar' || isMultiplayer) return;
    if (warDealing) return;
    if (warStage === 'tie') {
      if (!warBets.main || warBets.main * 2 + (warBets.tie || 0) > bankroll) {
        setAutoplayGame(null);
        return undefined;
      }
      const id = window.setTimeout(() => autoWarGoToWarRef.current(), 650);
      return () => window.clearTimeout(id);
    }
    if (warStage === 'showdown') {
      const id = window.setTimeout(() => {
        const last = warLastBets || {};
        const total = (last.main || 0) + (last.tie || 0);
        if (total <= 0 || total > bankroll) {
          setAutoplayGame(null);
          return;
        }
        autoWarNextRef.current();
        window.setTimeout(() => autoWarDealRef.current(), 320);
      }, 1100);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [autoplayGame, warDealing, warStage, bankroll, warBets, warLastBets]);

  const shortcutDispatchRef = useRef((_e) => {});
  shortcutDispatchRef.current = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    const target = e.target;
    const tag = target?.tagName?.toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
      // Enter inside a wager field commits the typed amount and then runs the deal shortcut,
      // so keyboard play keeps working after clicking into a bet box.
      // Crazy 4's play shortcuts read the amount typed in the play box, so they
      // must fire while that box still has focus.
      const c4PlayKey = activeGame === 'crazy4poker' && c4Stage === 'decision' && ['1', '2', '3', 'p'].includes(e.key.toLowerCase());
      const hcfKey = activeGame === 'highcardflush' && hcfStage === 'decision' && ['r', 'f'].includes(e.key.toLowerCase());
      if ((e.key !== 'Enter' || tag !== 'INPUT') && !c4PlayKey && !hcfKey) return;
      target.blur?.();
    }
    if (
      showGameSelector ||
      showSessionModal ||
      showBettingLimitsModal ||
      showSideBetRulesModal ||
      showStatsModal ||
      showBustedModal ||
      (isMultiplayer && mpStage === 'results')
    ) {
      return;
    }

    const key = e.key === 'Enter' ? 'enter' : e.key.toLowerCase();

    if (key === 'a' && ['roulette', 'craps', 'sicbo', 'baccarat', 'threecard', 'paigow', 'casinowar'].includes(activeGame)) {
      e.preventDefault();
      handleToggleAutoplay(activeGame);
      return;
    }

    if (activeGame === 'blackjack' || activeGame === 'freebet' || activeGame === 'spanish21') {
      if (key === 'enter') {
        if (gamePhase === 'betting') {
          e.preventDefault();
          handleDeal();
        } else if (gamePhase === 'settled') {
          e.preventDefault();
          handleResetForNextRound();
        }
        return;
      }
      if (key === 'i' && gamePhase === 'insurance') {
        e.preventDefault();
        const bjOffer = Boolean(slots[0]?.hands?.[0] && calculateHandTotal(slots[0].hands[0].cards, false).isBlackjack);
        if (bjOffer) handleEvenMoneyDecision(true);
        else handleInsuranceDecision(true, 0);
        return;
      }
      if (key === 'n' && gamePhase === 'insurance') {
        e.preventDefault();
        const bjOffer = Boolean(slots[0]?.hands?.[0] && calculateHandTotal(slots[0].hands[0].cards, false).isBlackjack);
        if (bjOffer) handleEvenMoneyDecision(false);
        else handleInsuranceDecision(false, 0);
        return;
      }
      if (gamePhase === 'player_turn') {
        if (key === 'h') {
          e.preventDefault();
          handleHit();
        } else if (key === 's') {
          e.preventDefault();
          handleStand();
        } else if (key === 'd') {
          const doubleInfo = activeHand ? calculateHandTotal(activeHand.cards, activeHand.isSplit) : null;
          if (!(isRigged && (activeHand?.isSplit || (doubleInfo?.total !== 10 && doubleInfo?.total !== 11)))) {
            e.preventDefault();
            handleDouble();
          }
        } else if (key === 'p') {
          e.preventDefault();
          handleSplit();
        } else if (key === 'r') {
          if (!activeHand?.isSplit) {
            e.preventDefault();
            handleSurrender();
          }
        }
      }
    } else if (activeGame === 'roulette') {
      if (key === 'enter') {
        e.preventDefault();
        handleSpinRoulette();
      }
    } else if (activeGame === 'baccarat') {
      if (key === 'enter') {
        e.preventDefault();
        handleDealBaccarat();
      }
    } else if (activeGame === 'craps') {
      if (key === 'enter') {
        e.preventDefault();
        handleRollCraps();
      }
    } else if (activeGame === 'ultimateth') {
      if (key === 'enter') {
        if (uthStage === 'betting' && !uthDealing) {
          e.preventDefault();
          handleDealUth();
        } else if (uthStage === 'showdown' && !isMultiplayer && !uthDealing) {
          e.preventDefault();
          handleNextUthHand();
        }
        return;
      }
      if (key === 'b' && !uthDealing && (!isMultiplayer || uthCardsRevealed)) {
        if (uthStage === 'preflop') {
          e.preventDefault();
          handleUthPreflopPlay(4);
        } else if (uthStage === 'flop') {
          e.preventDefault();
          handleUthFlopPlay(isAdvantage ? 3 : 2);
        } else if (uthStage === 'turn') {
          e.preventDefault();
          handleUthTurnPlay();
        } else if (uthStage === 'river') {
          e.preventDefault();
          handleUthRiverPlay();
        }
      } else if (key === 'f' && uthStage === 'river' && !uthDealing && (!isMultiplayer || uthCardsRevealed)) {
        e.preventDefault();
        handleUthRiverFold();
      } else if (key === 'c' && !uthDealing && (!isMultiplayer || uthCardsRevealed)) {
        if (uthStage === 'preflop') {
          e.preventDefault();
          handleUthPreflopCheck();
        } else if (uthStage === 'flop') {
          e.preventDefault();
          handleUthFlopCheck();
        } else if (uthStage === 'turn') {
          e.preventDefault();
          handleUthTurnCheck();
        }
      }
    } else if (activeGame === 'caribbeanstud') {
      if (key === 'enter') {
        if (cspStage === 'betting' && !cspDealing) {
          e.preventDefault();
          handleDealCsp();
        } else if (cspStage === 'showdown' && !cspDealing) {
          e.preventDefault();
          handleNextCspHand();
        }
        return;
      }
      if ((key === 'r' || key === 'b') && cspStage === 'decision' && !cspDealing) {
        e.preventDefault();
        handleCspRaise();
      } else if (key === 'f' && cspStage === 'decision' && !cspDealing) {
        e.preventDefault();
        handleCspFold();
      }
    } else if (activeGame === 'crazy4poker') {
      if (key === 'enter') {
        if (c4Stage === 'betting' && !c4Dealing) {
          e.preventDefault();
          handleDealC4();
        } else if (c4Stage === 'showdown' && !c4Dealing) {
          e.preventDefault();
          handleNextC4Hand();
        }
        return;
      }
      if (key === '1' && c4Stage === 'decision' && !c4Dealing) {
        e.preventDefault();
        handleC4Play(1);
      } else if (key === '2' && c4Stage === 'decision' && !c4Dealing) {
        e.preventDefault();
        handleC4Play(2);
      } else if (key === '3' && c4Stage === 'decision' && !c4Dealing) {
        e.preventDefault();
        handleC4Play(3);
      } else if (key === 'p' && c4Stage === 'decision' && !c4Dealing) {
        e.preventDefault();
        handleC4Play(null);
      } else if (key === 'f' && c4Stage === 'decision' && !c4Dealing) {
        e.preventDefault();
        handleC4Fold();
      }
    } else if (activeGame === 'djwild') {
      if (key === 'enter') {
        if (djStage === 'betting' && !djDealing) {
          e.preventDefault();
          handleDealDj();
        } else if (djStage === 'showdown' && !djDealing) {
          e.preventDefault();
          handleNextDjHand();
        }
        return;
      }
      if ((key === 'p' || key === 'b') && djStage === 'decision' && !djDealing) {
        e.preventDefault();
        handleDjPlay();
      } else if (key === 'f' && djStage === 'decision' && !djDealing) {
        e.preventDefault();
        handleDjFold();
      }
    } else if (activeGame === 'highcardflush') {
      if (key === 'enter') {
        if (hcfStage === 'betting' && !hcfDealing) {
          e.preventDefault();
          handleDealHcf();
        } else if (hcfStage === 'showdown' && !hcfDealing) {
          e.preventDefault();
          handleNextHcfHand();
        }
        return;
      }
      if (key === '1' && hcfStage === 'decision' && !hcfDealing) {
        e.preventDefault();
        handleHcfRaise(1);
      } else if (key === '2' && hcfStage === 'decision' && !hcfDealing) {
        e.preventDefault();
        handleHcfRaise(2);
      } else if (key === '3' && hcfStage === 'decision' && !hcfDealing) {
        e.preventDefault();
        handleHcfRaise(3);
      } else if (key === '4' && hcfStage === 'decision' && !hcfDealing) {
        e.preventDefault();
        handleHcfRaise(4);
      } else if (key === 'r' && hcfStage === 'decision' && !hcfDealing) {
        e.preventDefault();
        handleHcfRaise(null);
      } else if (key === 'f' && hcfStage === 'decision' && !hcfDealing) {
        e.preventDefault();
        handleHcfFold();
      }
    } else if (activeGame === 'casinowar') {
      if (key === 'enter') {
        if (warStage === 'betting' && !warDealing) {
          e.preventDefault();
          handleDealWar();
        } else if (warStage === 'showdown' && !warDealing) {
          e.preventDefault();
          handleNextWarHand();
        }
        return;
      }
      if (key === 's' && warStage === 'tie' && !warDealing) {
        e.preventDefault();
        handleWarSurrender();
      } else if (key === 'w' && warStage === 'tie' && !warDealing) {
        e.preventDefault();
        handleWarGoToWar();
      }
    } else if (activeGame === 'threecard') {
      if (key === 'enter') {
        if (tcpStage === 'betting' && !tcpDealing) {
          e.preventDefault();
          handleDealTcp();
        } else if (tcpStage === 'showdown' && !isMultiplayer && !tcpDealing) {
          e.preventDefault();
          handleNextTcpHand();
        }
        return;
      }
      if ((key === 'b' || key === 'p') && tcpStage === 'decision' && !tcpDealing && (!isMultiplayer || tcpCardsRevealed) && tcpBets.ante > 0) {
        e.preventDefault();
        handleTcpPlay();
      } else if (key === 'f' && tcpStage === 'decision' && !tcpDealing && (!isMultiplayer || tcpCardsRevealed) && tcpBets.ante > 0) {
        e.preventDefault();
        handleTcpFold();
      }
    } else if (activeGame === 'videopoker') {
      if (key === 'enter') {
        if ((vpStage === 'betting' || (vpStage === 'settled' && !isMultiplayer)) && !vpDealing) {
          e.preventDefault();
          handleDealVp();
        } else if (vpStage === 'hold' && !vpDealing) {
          e.preventDefault();
          handleDrawVp();
        } else if (vpStage === 'settled' && isMultiplayer && !vpDealing) {
          e.preventDefault();
          handleAdvanceVpMp();
        }
        return;
      }
      if (['1', '2', '3', '4', '5'].includes(key) && !vpDealing) {
        const idx = Number(key) - 1;
        e.preventDefault();
        if (vpStage === 'hold') {
          handleToggleVpHold(idx);
        } else {
          handleSelectVpCoins(idx + 1);
        }
      }
    } else if (activeGame === 'paigow') {
      if (key === 'enter') {
        if (pgStage === 'betting' && !pgDealing) {
          e.preventDefault();
          handleDealPaiGow();
        } else if (pgStage === 'setting' && !pgDealing && (!isMultiplayer || pgCardsRevealed)) {
          const hiCount = pgCardLocations.filter((loc) => loc === 'hi').length;
          const loCount = pgCardLocations.filter((loc) => loc === 'lo').length;
          if (pgDealerAutoPush || (hiCount === 5 && loCount === 2)) {
            e.preventDefault();
            handleSubmitPgHand();
          }
        } else if (pgStage === 'showdown' && !isMultiplayer && !pgDealing) {
          e.preventDefault();
          handleNextPgHand();
        }
        return;
      }
      if (key === 'h' && pgStage === 'setting' && !pgDealing && !pgDealerAutoPush && (!isMultiplayer || pgCardsRevealed)) {
        e.preventDefault();
        handleApplyPgHouseWay();
      } else if (['1', '2', '3', '4', '5', '6', '7'].includes(key) && pgStage === 'setting' && !pgDealing && !pgDealerAutoPush && (!isMultiplayer || pgCardsRevealed)) {
        e.preventDefault();
        handleTogglePgCard(Number(key) - 1);
      }
    } else if (activeGame === 'mississippistud') {
      if (key === 'enter') {
        if (msStage === 'betting' && !msDealing) {
          e.preventDefault();
          handleDealMs();
        } else if (msStage === 'showdown' && !isMultiplayer && !msDealing) {
          e.preventDefault();
          handleNextMsHand();
        }
        return;
      }
      if (['street3', 'street4', 'street5'].includes(msStage) && !msDealing && (!isMultiplayer || msCardsRevealed)) {
        if (key === '1' || key === '2' || key === '3') {
          e.preventDefault();
          handleMsStreetBet(Number(key));
        } else if (key === 'f') {
          e.preventDefault();
          handleMsFold();
        }
      }
    } else if (activeGame === 'sicbo') {
      if (key === 'enter') {
        e.preventDefault();
        handleRollSicbo();
      }
    } else if (activeGame === 'keno') {
      if (key === 'enter' && !kenoDrawing && kenoAutoplayMode === 'none') {
        e.preventDefault();
        handleStartKenoDraw();
      } else if (key === 'q' && !kenoDrawing && kenoAutoplayMode === 'none' && (!isMultiplayer || mpStage === 'wager')) {
        e.preventDefault();
        handleQuickPickKeno(10);
      } else if (key === 'a' && !isMultiplayer && (kenoAutoplayMode === 'endless' || (!kenoDrawing && kenoAutoplayMode === 'none'))) {
        e.preventDefault();
        handleToggleContinuousKenoAutoplay();
      }
    } else if (activeGame === 'letitride') {
      if (key === 'enter') {
        if (lirStage === 'betting' && !lirDealing) {
          e.preventDefault();
          handleDealLir();
        } else if (lirStage === 'showdown' && !isMultiplayer && !lirDealing) {
          e.preventDefault();
          handleNextLirHand();
        }
        return;
      }
      if (key === 'p' && !lirDealing && (lirStage === 'decision1' || lirStage === 'decision2') && (!isMultiplayer || lirCardsRevealed)) {
        e.preventDefault();
        handleLirPullBack();
      } else if (key === 'l' && !lirDealing && (lirStage === 'decision1' || lirStage === 'decision2') && (!isMultiplayer || lirCardsRevealed)) {
        e.preventDefault();
        handleLirLetItRide();
      }
    }
  };

  // All Small / All Tall / Make 'Em All progress is only tracked while a stake is live on one of them.
  const crapsBonusBetLive = (() => {
    const keys = ['allSmall', 'allTall', 'makeEmAll'];
    const hasBonus = (wagers) => keys.some((k) => (Number(wagers?.[k]) || 0) > 0);
    if (hasBonus(crapsBets)) return true;
    if (!isMultiplayer) return false;
    return activeBettors.some((p) => hasBonus(mpWagersPerPlayer[p.id]));
  })();

  useEffect(() => {
    const onKeyDown = (e) => shortcutDispatchRef.current?.(e);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-[#051108] text-white flex flex-col justify-between p-2 sm:p-5 select-none relative font-sans overflow-x-hidden">
      {/* GAME SELECTOR MODAL (SHOWN AFTER SESSION IS SELECTED) */}
      {showGameSelector && hasSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="bg-[#0e2716] border-2 border-emerald-600/80 rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl text-center space-y-4 relative my-auto">
            <button
              type="button"
              onClick={() => {
                setShowTableGamesMenu(false);
                setShowOtherGamesMenu(false);
                setShowGameSelector(false);
                setShowSessionModal(true);
              }}
              className="absolute top-3.5 left-3.5 text-[11px] font-bold text-amber-300 hover:text-white flex items-center gap-1 bg-amber-950/90 px-2.5 py-1.5 rounded-xl border border-amber-600/60 shadow cursor-pointer transition-colors"
            >
              <Layers size={13} /> Change Session
            </button>

            <Link
              to="/"
              className="absolute top-3.5 right-3.5 text-[11px] font-bold text-emerald-300 hover:text-white flex items-center gap-1 bg-emerald-950 px-2.5 py-1.5 rounded-xl border border-emerald-700/60"
            >
              <Home size={13} /> Exit to Home
            </Link>

            <button
              type="button"
              onClick={() => {
                setShowTableGamesMenu(false);
                setShowOtherGamesMenu(false);
                setShowGameSelector(false);
              }}
              className="absolute top-3.5 left-1/2 -translate-x-1/2 text-[11px] font-bold text-white flex items-center gap-1 bg-emerald-700 hover:bg-emerald-600 px-2.5 py-1.5 rounded-xl border border-emerald-400/60 shadow cursor-pointer transition-colors"
            >
              <ArrowLeft size={13} /> Resume Play
            </button>

            <div className="space-y-1.5 pt-7 sm:pt-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/90 border border-emerald-500/60 text-[11px] text-emerald-300 shadow">
                <Layers size={13} className="text-amber-400" />
                <span>Session: <strong className="text-amber-300">{currentSession?.name || 'Active Session'}</strong></span>
                <span>·</span>
                <span>Bankroll: <strong className="text-emerald-300">{money(bankroll)}</strong></span>
              </div>
              <h2 className="text-xl font-black text-amber-300">
                Select Casino Game
              </h2>
              <p className="text-[11px] text-emerald-300/80">
                Choose a casino game
              </p>
            </div>

            {(() => {
              const sections = [
              {
                title: null,
                games: [
                  {
                    key: 'blackjack',
                    name: 'Blackjack',
                    accent: 'emerald',
                    badge: isAdvantage ? '4-Deck' : isUnfair ? '8-Deck' : '6-Deck',
                    blurb: isRigged
                      ? '6:5 BJ · H17 · Double 10/11 Only · No DAS · Push on 22.'
                      : isUnfair
                      ? '6:5 BJ · Dealer Hits Soft 17 · No Resplit Aces · 5 Side Bets.'
                      : isAdvantage
                      ? '4-Deck · No Cut · Live Hi-Lo · 5-Card Charlie · 3:2 BJ · DAS.'
                      : '3:2 BJ · Dealer Stands 17 · Late Surrender · DAS · 5 Side Bets.',
                  },
                  {
                    key: 'roulette',
                    name: 'Roulette',
                    accent: 'purple',
                    badge: isAdvantage ? 'No Zero' : isRigged ? 'Triple 0' : isUnfair ? 'Double 0' : 'Single 0',
                    blurb: isRigged
                      ? 'Triple Zero (0/00/000) · Straight 32:1 · Basket (6:1).'
                      : isUnfair
                      ? 'American Double Zero (0 & 00) · Basket Bet (6:1) · Splits, Dozens.'
                      : isAdvantage
                      ? 'No Zero (36 Numbers) · 2% Win Bonus · Splits, Dozens.'
                      : 'European Single Zero (0) · First 4 (8:1) · Splits, Dozens.',
                  },
                  {
                    key: 'baccarat',
                    name: 'Baccarat',
                    accent: 'red',
                    badge: '8-Deck',
                    blurb: isRigged
                      ? 'Tie 7:1 · Banker 6=1:2, 7=Push · 5 Treasures (35:1/20:1) · Dragon & Pairs.'
                      : isUnfair
                      ? 'Tie 8:1 · 5 Treasures (Blazing 2-7s 40:1, Cover 5/12:1) · Dragon & Pairs.'
                      : isAdvantage
                      ? 'No Commission · Nat 9/8 3:2 · 5 Treasures Push on Tie · Dragon & Pairs.'
                      : 'Tie 9:1 · 5 Treasures (40:1/25:1/75:1/200:1) · Dragon Bonus · Pairs.',
                  },
                  {
                    key: 'craps',
                    name: 'Craps',
                    accent: 'cyan',
                    badge: '2-Dice',
                    blurb: isRigged
                      ? 'Crapless · 2,3,7,12 Lose Come-Out · No Free Odds.'
                      : isUnfair
                      ? 'Crapless Craps · Place 2-12 · Field 12 (2:1) · Free Odds.'
                      : isAdvantage
                      ? "Standard Craps · Push 2 on Pass · Push 11 on Don't Pass · Free Odds."
                      : "Standard Craps · Pass/Don't Pass · Field 12 (3:1) · Free Odds.",
                  },
                ],
              },
              {
                title: 'Poker Games',
                games: [
                  {
                    key: 'ultimateth',
                    name: "Ultimate Texas Hold 'Em",
                    accent: 'purple',
                    badge: '52-Cards',
                    blurb: isAdvantage
                      ? 'Check / 2x / 3x on Flop · Trips Flush 7:1.'
                      : isRigged
                      ? '4s+ Qualifies · Blind Str Push · Trips 5:1/4:1/2:1.'
                      : isUnfair
                      ? 'Equal Ante/Blind · 3x/4x, 2x, 1x · Trips Flush 6:1.'
                      : 'Equal Ante/Blind · 3x/4x, 2x, 1x · Trips Flush 7:1.',
                  },
                  {
                    key: 'threecard',
                    name: '3 Card Poker',
                    accent: 'teal',
                    badge: '3-Cards',
                    blurb: `Ante & Play (Q+ Qualifies${isAdvantage ? ' · 1 Dealer Card Exposed' : ''}) · Ante Bonus · Pair Plus · 6-Card (${isRigged ? '500:1' : '1,000:1'}).`,
                  },
                  {
                    key: 'caribbeanstud',
                    name: 'Caribbean Stud',
                    accent: 'fuchsia',
                    badge: '52-Cards',
                    blurb: isAdvantage
                      ? '2 Dealer Cards Exposed · Ace-High Qualifies · Raise 2x.'
                      : isRigged
                      ? 'Dealer Pair Qualifies · Ante Loses Under Two Pair · Royal 50:1.'
                      : isUnfair
                      ? 'A-K Qualifies · Reduced Raise Paytable · Royal 70:1.'
                      : 'A-K Qualifies · Raise 2x · Royal 100:1.',
                  },
                  {
                    key: 'crazy4poker',
                    name: 'Crazy 4 Poker',
                    accent: 'pink',
                    badge: '52-Cards',
                    blurb: isRigged
                      ? 'Ace-High Qualifies · 2x Max · Super Bonus Penalty · DiamondZ FOR 1.'
                      : isUnfair
                      ? 'K-High Qualifies · 3x with Two Pair+ · Queens Up + DiamondZ.'
                      : isAdvantage
                      ? 'K-High Qualifies · Play 1x–3x · Queens Up · DiamondZ 3♦ A/K Push.'
                      : 'K-High Qualifies · Play 1x–3x (AA+) · Super Bonus · Queens Up · DiamondZ.',
                  },
                  {
                    key: 'highcardflush',
                    name: 'High Card Flush',
                    accent: 'sky',
                    badge: '52-Cards',
                    blurb: isRigged
                      ? 'K-High Flush Qualifies · All Raises 1x · Ties Go to Dealer.'
                      : isUnfair
                      ? 'J-High Flush Qualifies · 6/7-Card Flush Max 2x · Ties Push.'
                      : isAdvantage
                      ? '7-High Flush Qualifies · Raise 2x/3x/4x · Flush + SF Bonuses.'
                      : 'Longest Flush Wins · Dealer 9-High · 5-Card 2x · 6/7-Card 3x.',
                  },
                  {
                    key: 'djwild',
                    name: 'DJ Wild Poker',
                    accent: 'blue',
                    badge: '53-Cards',
                    blurb: isAdvantage
                      ? '2 Jokers · 1 Dealer Card Exposed · Ante/Blind/2x Play · Trips · Bad Beat.'
                      : isRigged
                      ? 'No Joker · Dealer Wins Ties · Blind Pushes Full House or Lower.'
                      : isUnfair
                      ? 'Joker + Wild Deuces · Reduced Blind Pays · Trips · Two-Way Bad Beat.'
                      : 'Joker + Wild Deuces · Beat the Dealer · Blind 1,000:1 · Trips · Bad Beat.',
                  },
                  {
                    key: 'paigow',
                    name: 'Face Up Pai Gow',
                    accent: 'emerald',
                    badge: '53-Cards',
                    blurb: isAdvantage
                      ? 'Player Wins Copies · No Commission · 5,000:1 Fortune.'
                      : isRigged
                      ? 'Joker · A/K/Q-High Push · 2,500:1 Fortune · 30/10/3 Ace-High.'
                      : isUnfair
                      ? 'Semi-Wild Joker · Dealer A/K-High Push · 4,000:1 Fortune · 30:1 Ace-High.'
                      : 'Semi-Wild Joker · Dealer Ace-High Auto Push · No Commission 1:1 · Ace-High & Fortune Bonus.',
                  },
                  {
                    key: 'mississippistud',
                    name: 'Mississippi Stud',
                    accent: 'yellow',
                    badge: '52-Cards',
                    blurb: isAdvantage
                      ? 'Pair of 10s Wins · J+ 1:1 · Royal 500:1.'
                      : isRigged
                      ? '3 Streets · Royal 200:1 · Q+ 1:1 · 9–J Push · 3 Card Bonus.'
                      : isUnfair
                      ? '3 Streets (1x–3x) · Royal 300:1 · J+ Pays 1:1 · 7–10 Push · 3 Card Bonus.'
                      : '3 Streets (1x–3x) · Royal 500:1 · J+ Pays 1:1 · 6–10 Push · 3 Card Bonus.',
                  },
                  {
                    key: 'letitride',
                    name: 'Let It Ride',
                    accent: 'lime',
                    badge: '52-Cards',
                    blurb: isAdvantage
                      ? 'Pair of 8s+ 1:1 · Royal 1,000:1 · 3 Card Bonus.'
                      : isRigged
                      ? '3 Equal Bets · Pull Back or Let It Ride · Royal 300:1 · J+ 1:1 · 3 Card Bonus.'
                      : isUnfair
                      ? '3 Equal Bets · Pull Back or Let It Ride · Royal 500:1 · 10+ 1:1 · 3 Card Bonus.'
                      : '3 Equal Bets · Pull Back or Let It Ride · Royal 1,000:1 · 10+ 1:1 · 3 Card Bonus.',
                  },
                  {
                    key: 'videopoker',
                    name: 'Video Poker',
                    accent: 'indigo',
                    badge: isRigged ? '6/5 QoB' : isUnfair ? '8/5 JoB' : '9/6 JoB',
                    blurb: `${isAdvantage ? 'Jacks or Better + Joker' : isRigged ? 'Queens or Better' : 'Jacks or Better'} · ${isAdvantage ? '53' : '52'}-Card Draw · 1–5 Coins · 5-Coin Royal ${isRigged ? '2,000' : '4,000'} for 1.`,
                  },
                ],
              },
              {
                title: 'Blackjack',
                games: [
                  {
                    key: 'freebet',
                    name: 'Free Bet Blackjack',
                    accent: 'blue',
                    badge: isAdvantage ? '4-Deck' : isUnfair ? '8-Deck' : '6-Deck',
                    blurb: isRigged
                      ? '6:5 BJ · H17 · No Free Split Aces/9s · Push on 22 & 23 · 5 Side Bets.'
                      : isUnfair
                      ? '6:5 BJ · 8 Decks · No Free Double on 9 · No Resplit Aces · Push on 22.'
                      : isAdvantage
                      ? '4-Deck · Dealer 22 Busts · Free Doubles 9/10/11 · Free Splits · 3:2 BJ.'
                      : 'Free doubles on 9/10/11 · Free splits 2s–9s & Aces · Dealer 22 pushes · 3:2 BJ.',
                  },
                  {
                    key: 'spanish21',
                    name: 'Spanish 21',
                    accent: 'orange',
                    badge: isAdvantage ? '6-Deck + 10♠' : houseRulesMode === 'unfair' ? '8-Deck' : '6-Deck',
                    blurb: isRigged
                      ? '48-Card Decks · H17 · 21s Push · Dealer BJ Beats BJ · Double First 2 Only · Super Bonus Only.'
                      : isUnfair
                      ? '48-Card Decks · H17 · 3:2 BJ · Double Any Cards · Rescue · 21 Bonuses.'
                      : isAdvantage
                      ? '48-Card Decks + 10♠ · S17 · Live Count · 5-Card Charlie · Player 21 Always Wins.'
                      : '48-Card Decks (No 10s) · Player 21 Always Wins · Double Any Cards · Rescue · 21 Bonuses.',
                  },
                  {
                    key: 'blackjackswitch',
                    name: 'Blackjack Switch',
                    accent: 'tealDark',
                    badge: isAdvantage ? 'S17' : isUnfair ? '8-Deck' : '6-Deck',
                    blurb: isRigged
                      ? 'Switch · Push on 22 & 23 · No DAS · Super Match 40:1 Quads · Push 22 11:1.'
                      : isUnfair
                      ? '8 Decks · Double 9/10/11 · Natural BJ Pushes Dealer BJ · Super Match + Push 22.'
                      : isAdvantage
                      ? 'S17 · Switched BJ Counts · Early Surrender · Hit/Resplit Aces · Super Match + Push 22.'
                      : 'Switch top cards once · Dealer 22 pushes · BJ pays 1:1 · Super Match + Push 22.',
                  },
                  {
                    key: 'doubledownmadness',
                    name: 'Double Down Madness',
                    accent: 'slate',
                    badge: isAdvantage ? 'S17' : isUnfair ? '8-Deck' : '6-Deck',
                    blurb: isRigged
                      ? 'One Card Start · Double Once · Dealer 22 & 23 Push · 6:5 Unsuited BJ · 2 Random Side Bets.'
                      : isUnfair
                      ? 'One Card Start · Double Twice · No Double on Hard 9 · 2 Random Side Bets.'
                      : isAdvantage
                      ? 'S17 · 4 Decks · Count · Charlie · Tie Pays 1:2 · Suited Push 22 Only.'
                      : 'One Card Start · Hit & Double Repeatedly · Dealer 22 Pushes · Suited BJ 2:1 · 2 Random Side Bets.',
                  },
                ],
              },
              {
                title: 'Luck Games',
                games: [
                  {
                    key: 'sicbo',
                    name: 'Sic Bo',
                    accent: 'rose',
                    badge: '3-Dice',
                    blurb: isAdvantage
                      ? 'Big/Small & Odd/Even Win on Triples · Specific Triple 180:1 · Total 4/17 60:1.'
                      : isRigged
                      ? 'Main Bets Lose on Double/Triple · Combos 4:1 · 3-Match Single 2:1 · Specific Triple 150:1.'
                      : isUnfair
                      ? 'Big/Small & Odd/Even (Lose on Triple) · Specific Triple 150:1 · Any Triple 24:1 · Total 4/17 50:1.'
                      : 'Big/Small & Odd/Even (Lose on Triple) · Specific Triple 180:1 · Any Triple 30:1 · Total 4/17 60:1.',
                  },
                  {
                    key: 'casinowar',
                    name: 'Casino War',
                    accent: 'amber',
                    badge: isUnfair || isRigged ? '8-Decks' : '6-Decks',
                    blurb: isRigged
                      ? 'Highest Card Wins · Surrender Costs 75% · War Pays 1:2 · Tie 10:1.'
                      : isUnfair
                      ? 'Highest Card Wins · No Surrender · Second Tie Loses · Tie 9:1.'
                      : 'Highest Card Wins · Tie 10:1 · Surrender Half · War Pays 1:1.',
                  },
                  {
                    key: 'keno',
                    name: 'Keno',
                    accent: 'violet',
                    badge: isAdvantage ? '1–74 Board' : '1–80 Board',
                    blurb: isRigged
                      ? 'Pick 1–10 Spots · 18 Drawn · Quick Pick 5/10 & Autoplay · Max 5,000 for 1.'
                      : isUnfair
                      ? 'Pick 1–10 Spots · 20 Drawn · Quick Pick 5/10 & Autoplay · Max 5,000 for 1.'
                      : 'Pick 1–10 Spots · 20 Drawn · Quick Pick 5/10 & Autoplay · Max 10,000 for 1.',
                  },
                ],
              },
            ];

              const renderGameCard = (g) => {
                const accent = GAME_MENU_ACCENTS[g.accent] || GAME_MENU_ACCENTS.amber;
                const isCurrent = activeGame === g.key;
                return (
                  <div
                    key={g.key}
                    onClick={() => handleSelectGame(g.key)}
                    className={`p-3.5 min-h-[112px] rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between ${
                      isCurrent ? accent.active : accent.idle
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1.5 mb-1">
                        <span className={`text-sm font-black text-white leading-tight ${accent.name}`}>
                          {g.name}
                        </span>
                        <span className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded bg-white/10 text-slate-200 border border-white/20 uppercase whitespace-nowrap">
                          {g.badge}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-300 leading-snug">{g.blurb}</p>
                    </div>
                    <div className={`mt-2 text-[10px] font-bold ${accent.cta}`}>Play →</div>
                  </div>
                );
              };

              const topLevel = sections.find((sec) => !sec.title) || { games: [] };
              const groups = sections.filter((sec) => sec.title);
              const openGroup = groups.find((sec) => sec.title === menuGroup);

              if (openGroup) {
                return (
                  <div className="space-y-2 text-left">
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setMenuGroup(null)}
                        className="text-[10px] font-black uppercase tracking-[0.16em] text-amber-300 bg-amber-950/80 border border-amber-600/60 rounded-lg px-2 py-1 hover:text-white transition-colors cursor-pointer"
                      >
                        ← All Games
                      </button>
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-400/90">{openGroup.title}</span>
                      <span className="flex-1 h-px bg-emerald-800/70" />
                    </div>
                    <div key={`grp-${openGroup.title}`} className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fade-in">
                      {openGroup.games.map(renderGameCard)}
                    </div>
                  </div>
                );
              }

              return (
                <div key="all-games" className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fade-in">
                  {topLevel.games.map(renderGameCard)}
                  {groups.map((grp) => (
                    <div
                      key={grp.title}
                      onClick={() => setMenuGroup(grp.title)}
                      className="p-3.5 min-h-[136px] rounded-xl border-2 cursor-pointer transition-all shadow-lg hover:-translate-y-0.5 group flex flex-col justify-between bg-[#0b2416] border-emerald-600/70 hover:border-amber-400/80"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-1.5 mb-1">
                          <span className="text-sm font-black text-amber-200 leading-tight">{grp.title}</span>
                          <span className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded bg-white/10 text-slate-200 border border-white/20 uppercase whitespace-nowrap">
                            {grp.games.length} Games
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-300 leading-snug">
                          {grp.games.map((g) => g.name).join(' · ')}
                        </p>
                      </div>
                      <div className="mt-2 text-[10px] font-bold text-amber-300">Open →</div>
                    </div>
                  ))}
                </div>
              );
            })()}

            <div className="flex items-center gap-3 pt-1">
              <Link
                to="/"
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs shadow transition-colors text-center"
              >
                ← Exit to Home
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* BUSTED / SESSION COMPLETED MODAL */}
      {showBustedModal && bustedSessionStats && (
        <BustedSessionModal
          stats={bustedSessionStats}
          onNewSession={() => {
            setShowBustedModal(false);
            handleCreateSessionAndProceed();
          }}
          onGoHome={() => {
            setShowBustedModal(false);
            navigate('/');
          }}
        />
      )}

      {/* SESSION SELECTOR / MANAGER MODAL */}
      {showSessionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
          <div className="bg-[#0c2214] border-2 border-emerald-500/80 rounded-3xl w-full max-w-xl p-6 shadow-2xl space-y-4 relative max-h-[90vh] overflow-y-auto">
            {/* Top Navigation */}
            <div className="flex items-center justify-between pb-3 border-b border-emerald-800">
              <Link
                to="/"
                className="text-xs font-bold text-emerald-300 hover:text-white flex items-center gap-1 bg-emerald-950 px-3 py-1.5 rounded-xl border border-emerald-700/60"
              >
                <Home size={14} /> Exit to Home
              </Link>

              <button
                type="button"
                onClick={() => {
                  setShowSessionModal(false);
                  setShowTableGamesMenu(false);
                  setShowOtherGamesMenu(false);
                  setShowGameSelector(true);
                }}
                className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                title="Continue"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-amber-300 font-black text-xl">
                <Layers size={22} className="text-amber-400" />
                <span>Select Casino Session</span>
              </div>
              <p className="text-xs text-emerald-300/80">
                Choose an active session or create a new one (1,000 Starting Bankroll)
              </p>
            </div>

            {/* ACTIVE SESSIONS SECTION */}
            <div className="space-y-2">
              <span className="text-[11px] font-black text-emerald-400 uppercase tracking-wider block">
                Active Sessions ({sessions.filter((s) => s.status !== 'completed').length})
              </span>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {sessions.filter((s) => s.status !== 'completed').map((s) => {
                  const isActive = s.id === activeSessionId;
                  const isEditing = editingSessionId === s.id;
                  const isExpanded = expandedStatsSessionId === s.id;
                  const sSummary = summarizeGameStats(s.gameStats);

                  return (
                    <div
                      key={s.id}
                      onClick={(e) => {
                        const targetEl = /** @type {HTMLElement | null} */ (e.target);
                        if (targetEl?.closest('button') || targetEl?.closest('input')) return;
                        handleSelectSessionAndProceed(s.id);
                      }}
                      className={`p-3.5 rounded-2xl border transition-all flex flex-col gap-2 cursor-pointer group ${
                        isActive
                          ? 'border-amber-400 bg-[#0f341c] ring-2 ring-amber-400/40 shadow-lg'
                          : 'border-emerald-800/80 bg-[#081a0e] hover:border-emerald-600 hover:bg-[#0c2615]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={editingSessionName}
                                onChange={(e) => setEditingSessionName(e.target.value)}
                                className="bg-black/40 border border-amber-400 rounded px-2 py-0.5 text-xs text-amber-300 font-bold"
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveRenameSession(s.id)}
                                className="p-1 rounded bg-amber-500 text-black font-bold"
                              >
                                <Check size={14} />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-sm text-white group-hover:text-amber-300 transition-colors truncate">
                                {s.name}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingSessionId(s.id);
                                  setEditingSessionName(s.name);
                                }}
                                className="text-slate-400 hover:text-amber-300 cursor-pointer"
                                title="Rename session"
                              >
                                <Edit2 size={12} />
                              </button>
                              {isActive && (
                                <span className="text-[9px] px-1.5 py-0.2 bg-amber-400 text-black font-black rounded uppercase">
                                  Selected
                                </span>
                              )}
                            </div>
                          )}
                          <div className="text-[11px] text-emerald-400 font-mono mt-1">
                            Bankroll: <span className="font-black text-amber-300 text-xs">{money(s.bankroll)}</span> · Rounds: {s.roundsPlayed || 0}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedStatsSessionId((prev) => (prev === s.id ? null : s.id));
                            }}
                            className={`px-2.5 py-1.5 rounded-xl font-bold text-xs cursor-pointer border transition-colors ${
                              isExpanded
                                ? 'bg-emerald-600 text-white border-emerald-400'
                                : 'bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border-emerald-700/60'
                            }`}
                          >
                            Stats
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectSessionAndProceed(s.id)}
                            className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs cursor-pointer shadow transition-transform active:scale-95 flex items-center gap-1"
                          >
                            Play Game →
                          </button>
                          {sessions.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteSession(s.id);
                              }}
                              className="p-1.5 rounded-xl bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-600/40 cursor-pointer"
                              title="Delete session"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="bg-[#051209] p-2.5 rounded-xl border border-emerald-800/60 text-[10px] space-y-2 cursor-default"
                        >
                          <ChipsHistoryChart
                            history={s.chipHistory}
                            initialBankroll={
                              s.mode === 'friends' && Array.isArray(s.players) && s.players.length > 0
                                ? s.players.reduce((sum, p) => sum + (p.initialBankroll || s.startingBankroll || 1000), 0)
                                : (s.initialBankroll || DEFAULT_STARTING_BANKROLL)
                            }
                            currentBankroll={s.mode === 'friends' ? (s.players || []).reduce((sum, p) => sum + (p.bankroll || 0), 0) : (s.bankroll || 0)}
                            roundsPlayed={s.roundsPlayed || 0}
                            compact
                          />
                          <div className="grid grid-cols-5 font-bold text-emerald-400 border-b border-emerald-900/60 pb-1">
                            <span>Game</span>
                            <span className="text-center">Rounds</span>
                            <span className="text-right">Main P/L</span>
                            <span className="text-right">Side P/L</span>
                            <span className="text-right">Total P/L</span>
                          </div>
                          {GAME_KEYS.filter((gk) => sSummary.byGame[gk].rounds > 0).length === 0 ? (
                            <div className="text-slate-400 font-sans text-center py-1">No games played yet in this session.</div>
                          ) : (
                            GAME_KEYS.filter((gk) => sSummary.byGame[gk].rounds > 0).map((gk) => {
                              const gs = sSummary.byGame[gk];
                              return (
                                <div key={gk} className="grid grid-cols-5 font-mono items-center">
                                  <span className="text-slate-200 font-sans font-semibold">{GAME_DISPLAY_NAMES[gk]}</span>
                                  <span className="text-center text-amber-300">{gs.rounds}</span>
                                  <span className={`text-right ${gs.mainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {gs.mainNet > 0 ? `+${money(gs.mainNet)}` : money(gs.mainNet)}
                                  </span>
                                  <span className={`text-right ${gs.sideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {gs.sideNet > 0 ? `+${money(gs.sideNet)}` : money(gs.sideNet)}
                                  </span>
                                  <span className={`text-right font-bold ${gs.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {gs.totalNet > 0 ? `+${money(gs.totalNet)}` : money(gs.totalNet)}
                                  </span>
                                </div>
                              );
                            })
                          )}
                          <div className="grid grid-cols-5 font-mono items-center border-t border-emerald-900/60 pt-1 font-black">
                            <span className="text-amber-300 font-sans">TOTAL</span>
                            <span className="text-center text-amber-300">{sSummary.totalRounds}</span>
                            <span className={`text-right ${sSummary.totalMainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {sSummary.totalMainNet > 0 ? `+${money(sSummary.totalMainNet)}` : money(sSummary.totalMainNet)}
                            </span>
                            <span className={`text-right ${sSummary.totalSideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {sSummary.totalSideNet > 0 ? `+${money(sSummary.totalSideNet)}` : money(sSummary.totalSideNet)}
                            </span>
                            <span className={`text-right ${sSummary.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {sSummary.totalNet > 0 ? `+${money(sSummary.totalNet)}` : money(sSummary.totalNet)}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* CREATE NEW SESSION MODE TOGGLE */}
            <div className="pt-3 border-t border-emerald-800/80 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-emerald-400 uppercase tracking-wider block">
                  Create New Session
                </span>
                <div className="flex items-center gap-1 bg-[#06180c] p-1 rounded-xl border border-emerald-700/60">
                  <button
                    type="button"
                    onClick={() => setSessionCreateTab('single')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      sessionCreateTab === 'single'
                        ? 'bg-emerald-600 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Single Player
                  </button>
                  <button
                    type="button"
                    onClick={() => setSessionCreateTab('friends')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      sessionCreateTab === 'friends'
                        ? 'bg-amber-500 text-black shadow'
                        : 'text-slate-400 hover:text-amber-300'
                    }`}
                  >
                    <Users size={14} /> Play with Friends
                  </button>
                </div>
              </div>

              {sessionCreateTab === 'single' ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="New session name (starts at 1,000)..."
                    value={newSessionNameInput}
                    onChange={(e) => setNewSessionNameInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleCreateSessionAndProceed();
                    }}
                    className="flex-1 bg-[#06180c] border border-emerald-700/60 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={handleCreateSessionAndProceed}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:brightness-110 text-black font-black text-xs flex items-center gap-1 cursor-pointer shadow"
                  >
                    <Plus size={14} /> Create & Play
                  </button>
                </div>
              ) : (
                /* PLAY WITH FRIENDS SETUP */
                <div className="bg-[#071d0e] p-4 rounded-2xl border border-amber-500/50 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-amber-300 uppercase block mb-1">
                        Session Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Casino Night"
                        value={newSessionNameInput}
                        onChange={(e) => setNewSessionNameInput(e.target.value)}
                        className="w-full bg-[#041209] border border-amber-500/40 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-amber-300 uppercase block mb-1">
                        Starting Bankroll per Player
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 1000, 500, 2500"
                        value={friendsStartingBankroll}
                        onChange={(e) => setFriendsStartingBankroll(e.target.value)}
                        className="w-full bg-[#041209] border border-amber-500/40 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-amber-300 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  {/* FRIEND NAMES INPUT LIST */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold text-amber-300 uppercase">
                        Players ({friendNamesList.length})
                      </label>
                      {friendNamesList.length < 6 && (
                        <button
                          type="button"
                          onClick={() => setFriendNamesList((prev) => [...prev, `Player ${prev.length + 1}`])}
                          className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
                        >
                          <UserPlus size={12} /> Add Friend
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {friendNamesList.map((name, idx) => (
                        <div key={idx} className="flex items-center gap-1 bg-[#041209] p-1.5 rounded-xl border border-amber-900/40">
                          <span className="text-[10px] text-amber-400 font-bold px-1.5">{idx + 1}.</span>
                          <input
                            type="text"
                            value={name}
                            onChange={(e) => {
                              const updated = [...friendNamesList];
                              updated[idx] = e.target.value;
                              setFriendNamesList(updated);
                            }}
                            className="flex-1 bg-transparent text-xs text-white focus:outline-none font-bold"
                          />
                          {friendNamesList.length > 2 && (
                            <button
                              type="button"
                              onClick={() => setFriendNamesList((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-rose-400 p-1 hover:text-rose-300 cursor-pointer"
                              title="Remove player"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* SELECT DEALER */}
                  <div className="space-y-1 pt-1">
                    <label className="text-[10px] font-bold text-amber-300 uppercase block">
                      Select Dealer
                    </label>
                    <select
                      value={friendsDealerChoice}
                      onChange={(e) => setFriendsDealerChoice(e.target.value)}
                      className="w-full bg-[#041209] border border-amber-500/40 rounded-xl px-3 py-1.5 text-xs font-bold text-amber-300 focus:outline-none cursor-pointer"
                    >
                      <option value="system">House</option>
                      <option value="random">Random Player</option>
                      {friendNamesList.map((n, i) => {
                        const val = n.trim() || `Player ${i + 1}`;
                        return (
                          <option key={i} value={val}>
                            {val}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {/* DEALER HOUSE BANKROLL SETTING (DEFAULT ON) */}
                  <div className="pt-2 border-t border-amber-900/40 space-y-1">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={friendsDealerIsHouse}
                        onChange={(e) => setFriendsDealerIsHouse(e.target.checked)}
                        className="w-4 h-4 rounded text-amber-500 bg-black/40 border-amber-500/50 focus:ring-0 cursor-pointer"
                      />
                      <span className="text-xs font-bold text-amber-200">
                        Dealer acts as House (Dealer pays wins & collects player losses)
                      </span>
                    </label>
                    <p className="text-[10px] text-slate-400 leading-relaxed ml-6">
                      Default ON. When ON, non-dealer player wins come out of the Dealer player's bankroll and losses go to the Dealer. When OFF, the system house handles all payouts.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleCreateSessionAndProceed}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-xs shadow-lg cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <Users size={14} /> Start Friends Session →
                  </button>
                </div>
              )}
            </div>

            {/* BUTTON TO PROCEED WITH CURRENT ACTIVE SESSION */}
            {currentSession && currentSession.bankroll > 0 && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowSessionModal(false);
                    setShowTableGamesMenu(false);
                    setShowOtherGamesMenu(false);
                    setShowGameSelector(true);
                  }}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm shadow-xl cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-2"
                >
                  Continue to Select Game ({currentSession.name} · {money(bankroll)}) →
                </button>
              </div>
            )}

            {/* COMPLETED / BUSTED SESSIONS SECTION */}
            {sessions.some((s) => s.status === 'completed') && (
              <div className="pt-3 border-t border-emerald-800/80 space-y-2">
                <span className="text-[11px] font-black text-rose-400 uppercase tracking-wider block">
                  Completed / Busted Sessions ({sessions.filter((s) => s.status === 'completed').length})
                </span>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {sessions.filter((s) => s.status === 'completed').map((s) => {
                    const isExpanded = expandedStatsSessionId === s.id;
                    const sSummary = summarizeGameStats(s.gameStats);
                    return (
                      <div
                        key={s.id}
                        className="p-2.5 rounded-xl border border-rose-950 bg-[#160808] flex flex-col gap-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-200 truncate">{s.name}</span>
                              <span className="text-[8px] px-1 bg-rose-900/60 text-rose-300 rounded uppercase font-bold">Busted 0</span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              {s.roundsPlayed || 0} rounds · Peak: {s.peakBankroll?.toLocaleString() || DEFAULT_STARTING_BANKROLL} · Best: +{s.biggestWin?.toLocaleString() || 0}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setExpandedStatsSessionId((prev) => (prev === s.id ? null : s.id))}
                              className={`px-2 py-1 rounded-lg font-bold text-[10px] cursor-pointer border ${
                                isExpanded
                                  ? 'bg-rose-700 text-white border-rose-400'
                                  : 'bg-rose-950 hover:bg-rose-900 text-rose-300 border-rose-800/60'
                              }`}
                            >
                              Stats
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSession(s.id)}
                              className="p-1 rounded-lg bg-rose-950 hover:bg-rose-900 text-rose-400 border border-rose-700/40 cursor-pointer"
                              title="Delete log"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="bg-[#0e0404] p-2 rounded-lg border border-rose-900/60 text-[10px] space-y-2">
                            <ChipsHistoryChart
                              history={s.chipHistory}
                              initialBankroll={
                                s.mode === 'friends' && Array.isArray(s.players) && s.players.length > 0
                                  ? s.players.reduce((sum, p) => sum + (p.initialBankroll || s.startingBankroll || 1000), 0)
                                  : (s.initialBankroll || DEFAULT_STARTING_BANKROLL)
                              }
                              currentBankroll={s.mode === 'friends' ? (s.players || []).reduce((sum, p) => sum + (p.bankroll || 0), 0) : (s.bankroll || 0)}
                              roundsPlayed={s.roundsPlayed || 0}
                              compact
                            />
                            <div className="grid grid-cols-5 font-bold text-rose-300 border-b border-rose-900/40 pb-1">
                              <span>Game</span>
                              <span className="text-center">Rounds</span>
                              <span className="text-right">Main P/L</span>
                              <span className="text-right">Side P/L</span>
                              <span className="text-right">Total P/L</span>
                            </div>
                            {GAME_KEYS.filter((gk) => sSummary.byGame[gk].rounds > 0).length === 0 ? (
                              <div className="text-slate-400 font-sans text-center py-1">No games played yet in this session.</div>
                            ) : (
                              GAME_KEYS.filter((gk) => sSummary.byGame[gk].rounds > 0).map((gk) => {
                                const gs = sSummary.byGame[gk];
                                return (
                                  <div key={gk} className="grid grid-cols-5 font-mono items-center">
                                    <span className="text-slate-200 font-sans font-semibold">{GAME_DISPLAY_NAMES[gk]}</span>
                                    <span className="text-center text-amber-300">{gs.rounds}</span>
                                    <span className={`text-right ${gs.mainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                      {gs.mainNet > 0 ? `+${money(gs.mainNet)}` : money(gs.mainNet)}
                                    </span>
                                    <span className={`text-right ${gs.sideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                      {gs.sideNet > 0 ? `+${money(gs.sideNet)}` : money(gs.sideNet)}
                                    </span>
                                    <span className={`text-right font-bold ${gs.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                      {gs.totalNet > 0 ? `+${money(gs.totalNet)}` : money(gs.totalNet)}
                                    </span>
                                  </div>
                                );
                              })
                            )}
                            <div className="grid grid-cols-5 font-mono items-center border-t border-rose-900/50 pt-1 font-black">
                              <span className="text-amber-300 font-sans">TOTAL</span>
                              <span className="text-center text-amber-300">{sSummary.totalRounds}</span>
                              <span className={`text-right ${sSummary.totalMainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {sSummary.totalMainNet > 0 ? `+${money(sSummary.totalMainNet)}` : money(sSummary.totalMainNet)}
                              </span>
                              <span className={`text-right ${sSummary.totalSideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {sSummary.totalSideNet > 0 ? `+${money(sSummary.totalSideNet)}` : money(sSummary.totalSideNet)}
                              </span>
                              <span className={`text-right ${sSummary.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {sSummary.totalNet > 0 ? `+${money(sSummary.totalNet)}` : money(sSummary.totalNet)}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* RULES & LIMITS MODAL POPUP */}
      {showBettingLimitsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#0c2214] border-2 border-amber-500/80 rounded-3xl w-full max-w-2xl p-6 shadow-2xl space-y-4 relative max-h-[90vh] overflow-y-auto text-slate-200">
            <button
              type="button"
              onClick={() => setShowBettingLimitsModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 text-amber-300 font-black text-lg border-b border-emerald-800 pb-2">
              <Info size={20} />
              <span>Rules &amp; Limits: {GAME_DISPLAY_NAMES[activeGame] || 'Game Guide'}</span>
            </div>

            {isAdvantage && ADVANTAGE_RULES_BY_GAME[activeGame] && (
              <div className="bg-[#1a1206] p-3.5 rounded-xl border-2 border-amber-500/70 space-y-1.5">
                <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">Advantage Mode Rules</div>
                <ul className="list-disc pl-4 text-[11px] text-amber-100/90 space-y-1">
                  {ADVANTAGE_RULES_BY_GAME[activeGame].map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ul>
                <div className="text-[10px] text-amber-200/70">
                  Where these differ from the standard rules below, these apply.
                </div>
              </div>
            )}

            {activeGame === 'blackjack' || isFreeBet || isSpanish21 ? (
              <div className="space-y-3.5 text-xs">
                {isSpanish21 && (
                  <div className="bg-[#1a1206] p-3.5 rounded-xl border-2 border-amber-500/70 space-y-1.5">
                    <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">Spanish 21 Rules</div>
                    <ul className="list-disc pl-4 text-[11px] text-amber-100/90 space-y-1">
                      <li><strong>Decks:</strong> {houseRulesMode === 'unfair' ? '8' : '6'} Spanish decks — every 10 removed (J, Q, K stay){isAdvantage ? ', with all four 10♠ added back' : ''}. Dealer {isAdvantage ? 'stands on all 17s' : 'hits soft 17'}.</li>
                      <li><strong>Player 21 always wins:</strong> a player 21 beats a dealer 21{isRigged ? ' (Rigged: 21s push)' : ''}, and a natural beats a dealer natural{isRigged ? ' (Rigged: dealer natural beats yours)' : ''}.</li>
                      <li><strong>Doubling:</strong> double on any number of cards{isRigged ? ' (Rigged: first two cards only)' : ''}, including after a split{houseRulesMode === 'unfair' ? ' (Unfair: no re-doubling)' : ''}.</li>
                      {!isRigged && <li><strong>Double Down Rescue:</strong> after doubling, rescue and forfeit only your original bet.</li>}
                      <li><strong>Late surrender</strong> on any initial two cards.</li>
                      <li><strong>21 bonuses (void if doubled{isRigged ? ', Super Bonus only in Rigged' : ''}):</strong> 5-card 3:2 · 6-card 2:1 · 7+ card 3:1 · 6-7-8 / 7-7-7 mixed 3:2, suited 2:1, spades 3:1.</li>
                      <li><strong>Super Bonus:</strong> suited 7-7-7 against a dealer 7 pays 10× table max (50× when your bet is at least 25% of the table maximum).</li>
                    </ul>
                  </div>
                )}
                {isFreeBet && (
                  <div className="bg-[#1a1206] p-3.5 rounded-xl border-2 border-amber-500/70 space-y-1.5">
                    <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">Free Bet Blackjack Rules</div>
                    <ul className="list-disc pl-4 text-[11px] text-amber-100/90 space-y-1">
                      <li><strong>Free Double:</strong> on any initial two-card hard 9, 10 or 11 the house doubles for you (free bet token). Win and both wagers pay even money; lose or push and only your own wager is at risk.</li>
                      <li><strong>Free Split:</strong> any pair of 2s through 9s or Aces splits for free, including resplitting up to four hands, with free doubles allowed after the split.</li>
                      <li><strong>The Catch:</strong> a dealer total of 22 pushes every remaining hand (a natural blackjack still pays {isUnfair ? '6:5' : '3:2'}).</li>
                      <li><strong>Pot of Gold:</strong> pays on how many free bet tokens you collect on one hand — 1 = 3:1, 2 = 10:1, 3 = 30:1, 4 = 60:1, 5 = 100:1, 6+ = 300:1.</li>
                      <li><strong>TriLux:</strong> your two cards plus the dealer upcard make a flush, straight, three of a kind or straight flush — pays 9:1 flat.</li>
                    </ul>
                    {isRigged && (
                      <div className="text-[11px] text-rose-300 font-bold">
                        Rigged: the dealer also pushes 23, 6:5 blackjack, no free split for Aces or 9s.
                      </div>
                    )}
                    {isUnfair && !isRigged && (
                      <div className="text-[11px] text-rose-300 font-bold">
                        Unfair: 6:5 blackjack, 8 decks, no free double on 9, no resplitting Aces.
                      </div>
                    )}
                    {isAdvantage && (
                      <div className="text-[11px] text-emerald-300 font-bold">
                        Advantage: 4 decks and a dealer 22 is a bust, so the free bet tokens are pure upside.
                      </div>
                    )}
                  </div>
                )}
                {/* 1. HOW TO PLAY */}
                <div className="bg-[#06180c] p-3.5 rounded-xl border border-emerald-700/60 space-y-2">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">1. How to Play (Game Loop)</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-emerald-100/90 leading-relaxed font-sans">
                    <li><strong>Place Your Wager:</strong> Select chip denominations and click the Main betting spot. Optionally add chips to {isSpanish21 ? 'the Match the Dealer side bet' : isFreeBet ? 'any side bets (Pot of Gold, TriLux)' : 'any side bets (Perfect Pairs, 21+3, 777, Buster, Lucky Lucky)'}.</li>
                    <li><strong>Deal:</strong> Tap <em>Deal [Enter / Space]</em>. You receive 2 cards face up; the dealer receives 1 upcard and 1 face-down hole card.</li>
                    <li><strong>Insurance Offer:</strong> If dealer's upcard is an Ace, you may buy Insurance (costs 1/2 of main bet; pays 2:1 if dealer has blackjack).</li>
                    <li><strong>Player Actions:</strong> Take your turn on each hand:
                      <ul className="list-disc pl-4 mt-0.5 space-y-0.5 text-emerald-200">
                        <li><strong>Hit <Key>H</Key>:</strong> Draw another card. Bust if total exceeds 21.</li>
                        <li><strong>Stand <Key>S</Key>:</strong> Keep current hand and end your turn.</li>
                        <li><strong>Double Down <Key>D</Key>:</strong> Double your main bet and receive {isSpanish21 ? '1 card (with Double Down Rescue available)' : 'exactly 1 final card'} {isRigged && !isSpanish21 ? '(totals of 10 or 11 only)' : ''}.</li>
                        <li><strong>Split <Key>P</Key>:</strong> Split matching rank cards into two separate hands (up to 4 hands per seat).</li>
                        {!isFreeBet && <li><strong>Surrender <Key>R</Key>:</strong> Forfeit initial 2 cards to recover half your main bet.</li>}
                      </ul>
                    </li>
                    <li><strong>Dealer Turn:</strong> Dealer reveals hole card and draws to at least 17 {isSpanish21 ? (isAdvantage ? '(stands on all 17s)' : '(hits soft 17)') : isFreeBet ? (isRigged ? '(hits soft 17; dealer 22 & 23 push)' : isAdvantage ? '(hits soft 17; dealer 22 busts)' : '(hits soft 17; dealer 22 pushes)') : isRigged ? '(hits soft 17; dealer 22 pushes all non-busted player hands)' : isUnfair ? '(hits soft 17)' : '(stands on all 17s)'}.</li>
                    <li><strong>Resolution:</strong> Highest hand &le; 21 wins! Natural Blackjack pays {isSpanish21 ? '3:2' : isUnfair ? '6:5' : '3:2'}.</li>
                  </ol>
                </div>

                {/* 2. WHAT EACH THING DOES */}
                <div className="bg-[#06180c] p-3.5 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">2. What Each Spot &amp; Button Does</div>
                  <ul className="text-emerald-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Main Bet Spot:</strong> Primary 1:1 wager against the dealer. Natural 21 pays {isSpanish21 ? '3:2' : isUnfair ? '6:5' : '3:2'}.</li>
                    <li><strong className="text-amber-300">Side Bet Circles:</strong> {isSpanish21 ? 'Match the Dealer resolves against the dealer upcard.' : isFreeBet ? 'Pot of Gold and TriLux resolve on free tokens and initial cards.' : 'Perfect Pairs, 21+3, 777, Buster, Lucky Lucky resolve on initial cards.'}</li>
                    <li><strong className="text-amber-300">Double / Rebet / Clear:</strong> Doubles bets, restores previous round wagers, or clears felt.</li>
                  </ul>
                </div>

                {/* 3. TABLE LIMITS & RULES */}
                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 font-mono space-y-1">
                  <div className="text-amber-300 font-bold text-xs">{currentBjTier.name} ({money(currentBjTier.minBet)}-{money(currentBjTier.maxBet)})</div>
                  <div>Min Main Bet: <span className="text-amber-400 font-bold">{money(currentBjTier.minBet)}</span> · Max: <span className="text-amber-400 font-bold">{money(currentBjTier.maxBet)}</span></div>
                  <div>Shoe: <span className="text-emerald-300 font-bold">{isSpanish21 ? (isAdvantage ? '6 Spanish Decks + Four 10♠' : houseRulesMode === 'unfair' ? '8 Spanish Decks' : '6 Spanish Decks') : isAdvantage ? '4 Decks · No Cut Card' : isUnfair ? '8 Decks' : '6 Decks'}</span> · Chips: {currentBjTier.chips.map((c) => money(c)).join(', ')}</div>
                  <div className="text-[10px] text-amber-200/80">Dealer: {isSpanish21
                    ? (isRigged
                      ? 'H17 · 3:2 Blackjack · 21s Push · Dealer BJ Beats BJ · Double First 2 Only · Super Bonus Only'
                      : isAdvantage
                      ? 'S17 · 3:2 Blackjack · Live Hi-Lo Count · 5-Card Charlie · Player 21 Always Wins · Rescue'
                      : houseRulesMode === 'unfair'
                      ? 'H17 · 3:2 Blackjack · 8 Spanish Decks · Double Any Cards · No Re-Doubling · Rescue'
                      : 'H17 · 3:2 Blackjack · Player 21 Always Wins · Double Any Cards · Late Surrender · Rescue')
                    : isFreeBet
                    ? (isRigged
                      ? 'H17 · 6:5 Blackjack · Dealer 22 & 23 Push · No Free Split Aces/9s'
                      : isUnfair
                      ? 'H17 · 6:5 Blackjack · Dealer 22 Pushes · No Free Double on 9 · No Resplit Aces'
                      : isAdvantage
                      ? 'H17 · 3:2 Blackjack · Dealer 22 Busts · Free Doubles & Splits'
                      : 'H17 · 3:2 Blackjack · Dealer 22 Pushes · Free Doubles & Splits')
                    : isRigged ? 'H17 · Dealer 22 Pushes Non-Busted · No DAS · Double 10/11 Only' : isAdvantage ? 'S17 · 3:2 Blackjack · Live Hi-Lo Count · 5-Card Charlie' : isUnfair ? 'H17 · 6:5 Blackjack' : 'S17 · 3:2 Blackjack · Full DAS'}</div>
                </div>
              </div>
            ) : activeGame === 'blackjackswitch' ? (
              <div className="space-y-3.5 text-xs">
                <div className="bg-[#06180c] p-3.5 rounded-xl border border-emerald-700/60 space-y-2">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">1. How to Play</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-emerald-100/90 leading-relaxed font-sans">
                    <li><strong>Two Equal Main Bets:</strong> Place an equal wager on Hand 1 and Hand 2, plus optional <strong>Super Match</strong> and <strong>Push 22</strong> side bets.</li>
                    <li><strong>Deal <Key>Enter</Key>:</strong> Both hands receive 2 face-up cards; the dealer receives 1 upcard and 1 hole card. Super Match settles immediately.</li>
                    <li><strong>Switch Top Cards <Key>W</Key>:</strong> Before acting on Hand 1, you may swap the top cards between Hand 1 and Hand 2 once.</li>
                    <li><strong>Play Each Hand:</strong> Hit <Key>H</Key>, Stand <Key>S</Key>, Double <Key>D</Key> ({isUnfair && !isAdvantage ? 'hard 9, 10, or 11 only' : 'any two cards'}{isRigged ? '; no double after split' : '; DAS allowed'}), Split <Key>P</Key> ({isRigged ? 'disabled in Rigged mode' : isAdvantage ? 'up to 4 hands; split Aces can hit, double, or resplit' : 'up to 4 hands; 1 card to split Aces'}){isAdvantage ? ', or Early Surrender <Key>R</Key>' : ''}.</li>
                    <li><strong>Dealer Turn:</strong> Dealer draws to 16 and {isAdvantage ? 'stands on all 17s' : 'hits soft 17'}. A dealer {isRigged ? '22 or 23' : '22'} pushes all non-busted player hands (except natural Blackjacks).</li>
                  </ol>
                </div>

                <div className="bg-[#06180c] p-3.5 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">2. Spots &amp; Side Bets</div>
                  <ul className="text-emerald-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Main Bet Circles (×2):</strong> Synchronized equal bets. Natural Blackjack pays {isAdvantage ? '3:2' : '1:1'}{isUnfair && !isRigged ? ' (pushes dealer BJ)' : ''}; switched 21 counts as regular 21{isAdvantage ? ' (Advantage: switched BJ counts as natural)' : ''}.</li>
                    <li><strong className="text-amber-300">Super Match:</strong> 4-card poker hand formed by your two initial starting hands (Pair up to Four of a Kind).</li>
                    <li><strong className="text-amber-300">Push 22:</strong> Pays <strong>11:1</strong> whenever the dealer finishes on exactly 22.</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 font-mono space-y-1">
                  <div className="text-amber-300 font-bold text-xs">{currentBjTier.name} ({money(currentBjTier.minBet)}–{money(currentBjTier.maxBet)} per hand)</div>
                  <div>Min Wager (×2): <span className="text-amber-400 font-bold">{money(currentBjTier.minBet * 2)}</span> · Side Bet Max: <span className="text-amber-400 font-bold">{money(sideBetCap(currentBjTier, 75))}</span></div>
                  <div>Shoe: <span className="text-emerald-300 font-bold">{isUnfair && !isAdvantage ? '8 Decks' : '6 Decks'}</span> · Dealer: <span className="text-amber-200/90">{isAdvantage ? 'S17 · 3:2 BJ · Early Surrender · Hit/Resplit Aces' : isRigged ? 'H17 · 1:1 BJ · Push 22 & 23 · No Splits · No DAS' : isUnfair ? 'H17 · 1:1 BJ · Double 9/10/11 · Natural Pushes Dealer BJ' : 'H17 · 1:1 BJ · Dealer 22 Pushes · DAS'}</span></div>
                </div>
              </div>
            ) : activeGame === 'doubledownmadness' ? (
              <div className="space-y-3.5 text-xs">
                <div className="bg-[#101215] p-3.5 rounded-xl border border-slate-600/70 space-y-2">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">1. How to Play</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-slate-100/90 leading-relaxed font-sans">
                    <li><strong>Bet:</strong> Place the main wager plus the two side bets offered at this table, and insurance whenever the dealer shows an Ace.</li>
                    <li><strong>Deal:</strong> You get a single face-up card; the dealer takes one upcard and one hole card.</li>
                    <li><strong>Every Card Is a Decision:</strong> Stand, Hit, or Double Down, which adds the current total stake again. You may hit after doubling and double again ({ddmTableRules.maxDoubles === Infinity ? 'no limit' : `up to ${ddmTableRules.maxDoubles}x`} per hand).</li>
                    <li><strong>Ace Rule:</strong> If your starting card is an Ace you receive exactly one more card, then the hand stands.</li>
                    <li><strong>Dealer {ddmTableRules.pushTotals.join(' & ')}:</strong> Main wagers and doubles push instead of winning. The dealer always plays the hand out.</li>
                    <li><strong>No Splits, No Surrender.</strong> Blackjack pays {ddmRatio(ddmTableRules.bjSuited)} suited and {ddmRatio(ddmTableRules.bjUnsuited)} unsuited.</li>
                  </ol>
                </div>
                <div className="bg-[#101215] p-3.5 rounded-xl border border-slate-600/70 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">2. What Each Spot Does</div>
                  <ul className="text-slate-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Main Bet:</strong> Paid 1:1; a suited natural pays 2:1.</li>
                    <li><strong className="text-amber-300">Doubles:</strong> Grow the stake, and the whole stake pays 1:1 when the hand wins.</li>
                    <li><strong className="text-amber-300">Side Bets:</strong> Push 22, Matchmaker Madness, War is Madness and House Money; two of the four are offered at each table.</li>
                    <li><strong className="text-amber-300">House Money:</strong> Collect the win or press it onto the main bet.</li>
                  </ul>
                </div>
                <div className="bg-[#101215] p-3 rounded-xl border border-slate-600/70 font-mono space-y-1">
                  <div className="text-amber-300 font-bold text-xs">{currentBjTier.name} ({money(currentBjTier.minBet)}-{money(currentBjTier.maxBet)})</div>
                  <div>Min Main Bet: <span className="text-amber-400 font-bold">{money(currentBjTier.minBet)}</span> · Max: <span className="text-amber-400 font-bold">{money(currentBjTier.maxBet)}</span></div>
                  <div>Shoe: <span className="text-slate-200 font-bold">{ddmTableRules.decks} Decks</span> · Chips: {currentBjTier.chips.map((c) => money(c)).join(', ')}</div>
                  <div className="text-[10px] text-amber-200/80">Side caps: Push 22 / Matchmaker / House Money {money(sideBetCap(currentBjTier, 25))} · War {money(currentBjTier.maxBet)}</div>
                </div>
              </div>
            ) : activeGame === 'roulette' ? (
              <div className="space-y-3.5 text-xs">
                {/* 1. HOW TO PLAY */}
                <div className="bg-[#120824] p-3.5 rounded-xl border border-purple-700/60 space-y-2">
                  <div className="text-purple-300 font-bold text-sm uppercase tracking-wide">1. How to Play (Game Loop)</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-purple-100/90 leading-relaxed font-sans">
                    <li><strong>Place Your Chips:</strong> Select a chip value and click on individual numbers, border splits, streets, corners, dozens, columns, or even-money spots (or enter amounts in input boxes).</li>
                    <li><strong>Spin:</strong> Tap <em>Spin Wheel [Enter / Space]</em>. The roulette wheel spins with real physics and the ball bounces until settling.</li>
                    <li><strong>Settlement:</strong> The winning pocket illuminates on both wheel and felt. All winning wagers are paid instantly based on true odds.</li>
                  </ol>
                </div>

                {/* 2. WHAT EACH THING DOES */}
                <div className="bg-[#120824] p-3.5 rounded-xl border border-purple-700/60 space-y-1.5">
                  <div className="text-purple-300 font-bold text-sm uppercase tracking-wide">2. What Each Spot &amp; Button Does</div>
                  <ul className="text-purple-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Straight Up ({isAdvantage ? '1–36' : '0–36, 00, 000'}):</strong> Exact single number ({isRigged ? '32:1' : '35:1'}{isAdvantage ? ' + 2% bonus' : ''}).</li>
                    <li><strong className="text-amber-300">Split (2 Numbers):</strong> Placed on the line between adjacent numbers (17:1).</li>
                    <li><strong className="text-amber-300">Street / Trio:</strong> Covers 3 numbers across a row or green zero combinations (11:1).</li>
                    <li><strong className="text-amber-300">Corner / First 4:</strong> Covers 4 intersecting numbers (8:1).</li>
                    <li><strong className="text-amber-300">Basket:</strong> Covers 0, 00, {isRigged ? '000, ' : ''}1, 2, 3 (6:1).</li>
                    <li><strong className="text-amber-300">Six Line:</strong> Covers 2 adjacent rows of 3 numbers (5:1).</li>
                    <li><strong className="text-amber-300">1st 12 / 2nd 12 / 3rd 12:</strong> Dozens covering 12 numbers (2:1).</li>
                    <li><strong className="text-amber-300">Column (2:1):</strong> Covers 12 numbers in a horizontal column (2:1).</li>
                    <li><strong className="text-amber-300">Red / Black / Odd / Even / 1-18 / 19-36:</strong> Even-money wagers (1:1).</li>
                    {isRigged && <li><strong className="text-amber-300">Green:</strong> Trio bet covering 0, 00, and 000 (11:1).</li>}
                  </ul>
                </div>

                {/* 3. TABLE LIMITS & RULES */}
                <div className="bg-[#120824] p-3 rounded-xl border border-purple-700/60 font-mono space-y-1">
                  <div className="text-purple-300 font-bold text-xs">{currentRouletteTier.name} ({money(currentRouletteTier.minBet)}-{money(currentRouletteTier.maxBet)})</div>
                  <div>Min Wager: <span className="text-amber-400 font-bold">{money(currentRouletteTier.minBet)}</span> · Straight Max: <span className="text-amber-400 font-bold">{money(getRouletteMaxBet('straight'))}</span></div>
                  <div>Wheel: <span className="text-purple-300 font-bold">{isAdvantage ? 'Zero Removed (36 Pockets · 2% Win Bonus)' : isRigged ? 'Triple Zero (39 Pockets · Straight 32:1)' : isUnfair ? 'American Double Zero (38 Pockets)' : 'European Single Zero (37 Pockets)'}</span></div>
                </div>
              </div>
            ) : activeGame === 'craps' ? (
              <div className="space-y-3.5 text-xs">
                {/* 1. HOW TO PLAY */}
                <div className="bg-[#081a28] p-3.5 rounded-xl border border-cyan-700/60 space-y-2">
                  <div className="text-cyan-300 font-bold text-sm uppercase tracking-wide">1. How to Play (Game Loop)</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-cyan-100/90 leading-relaxed font-sans">
                    <li><strong>Come-Out Roll:</strong> Place bet on {isCraplessCraps ? 'Pass Line (Crapless Craps removes Don\'t Pass, Don\'t Come, and Laying Odds)' : 'Pass Line or Don\'t Pass'}. Roll dice. Pass wins on {isRigged ? '11 (2, 3, 7, 12 lose)' : isCraplessCraps ? '7 (all other totals establish a Point)' : '7/11, loses on 2/3/12'}.</li>
                    <li><strong>Establish Point:</strong> A roll of {isCraplessCraps ? '2, 3, 4, 5, 6, 8, 9, 10, 11, or 12' : '4, 5, 6, 8, 9, or 10'} establishes the Point. Puck flips to ON.</li>
                    <li><strong>Point Phase:</strong> Take Free Odds behind Pass Line, Place bets on individual numbers, or play Come / Field / Props / Hardways.</li>
                    <li><strong>Shooting:</strong> Roll until the Point is hit (Pass Line wins!) or a 7-out occurs (Pass Line loses{isCraplessCraps ? '' : ', Don\'t Pass wins'}, all place bets cleared).</li>
                  </ol>
                </div>

                {/* 2. WHAT EACH THING DOES */}
                <div className="bg-[#081a28] p-3.5 rounded-xl border border-cyan-700/60 space-y-1.5">
                  <div className="text-cyan-300 font-bold text-sm uppercase tracking-wide">2. What Each Spot &amp; Button Does</div>
                  <ul className="text-cyan-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-cyan-300">Pass Line &amp; Come:</strong> Wins on {isCraplessCraps ? '7; all other totals set the point' : `7/11${isAdvantage ? ' (2 pushes Pass)' : ''}`}; wins if Point hits before 7 (1:1).</li>
                    {!isCraplessCraps && <li><strong className="text-cyan-300">Don't Pass &amp; Don't Come:</strong> Wins on 2/3 ({isAdvantage ? '11 push' : '12 push'}); wins if 7 rolls before Point (1:1).</li>}
                    <li><strong className="text-cyan-300">{isCraplessCraps ? 'Free Odds:' : 'Free & Lay Odds:'}</strong> 0% house edge true odds behind {isCraplessCraps ? 'Pass' : 'Pass / Don\'t Pass'} {isRigged ? '(Disabled in Rigged)' : ''}.</li>
                    <li><strong className="text-cyan-300">Place Bets:</strong> Wagers on {isCraplessCraps ? '2, 3, 4, 5, 6, 8, 9, 10, 11, 12' : '4, 5, 6, 8, 9, 10'} to roll before 7. Stays active across rolls.</li>
                    <li><strong className="text-cyan-300">Field:</strong> Single-roll bet winning on 2 (2:1), 12 ({isUnfair ? '2:1' : '3:1'}), 3, 4, 9, 10, 11 (1:1).</li>
                    <li><strong className="text-cyan-300">Props &amp; Horn:</strong> Single-roll bets on Any 7 (4:1), Any Craps (7:1), 11/3 (15:1), 2/12 (30:1).</li>
                    <li><strong className="text-cyan-300">Hardways:</strong> Wins on exact pairs (2-2, 3-3, 4-4, 5-5) before 7 or easy total.</li>
                    <li><strong className="text-cyan-300">All Small / Tall / Make 'Em All:</strong> Multi-roll bonus tracking 2-6 and 8-12 before 7.</li>
                  </ul>
                </div>

                {/* 3. TABLE LIMITS & RULES */}
                <div className="bg-[#081a28] p-3 rounded-xl border border-cyan-700/60 font-mono space-y-1">
                  <div className="text-cyan-300 font-bold text-xs">{currentCrapsTier.name} ({money(currentCrapsTier.minBet)}-{money(currentCrapsTier.maxBet)})</div>
                  <div>Min Wager: <span className="text-amber-400 font-bold">{money(currentCrapsTier.minBet)}</span> · Max Line/Place: <span className="text-amber-400 font-bold">{money(currentCrapsTier.maxBet)}</span></div>
                  <div>Mode: <span className="text-cyan-300 font-bold">{isRigged ? 'Rigged (2/3/7/12 lose on Come-out, Free Odds banned)' : isCraplessCraps ? 'Crapless Craps (2-12 Points · No Don\'t Pass / Don\'t Come / Lay Odds)' : 'Standard Fair Craps'}</span></div>
                </div>
              </div>
            ) : activeGame === 'baccarat' ? (
              <div className="space-y-3.5 text-xs">
                {/* 1. HOW TO PLAY */}
                <div className="bg-[#092415] p-3.5 rounded-xl border border-emerald-700/60 space-y-2">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">1. How to Play (Game Loop)</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-emerald-100/90 leading-relaxed font-sans">
                    <li><strong>Place Bets:</strong> Wager on Player, Banker, or Tie, plus optional 5 Treasures, Dragon Bonus, and Pair spots directly on the felt.</li>
                    <li><strong>Deal:</strong> Tap <em>Deal Hand</em>. 2 cards are dealt to Player and 2 to Banker.</li>
                    <li><strong>Third-Card Rules:</strong> Player draws on 0–5 (unless a Natural 8/9 is dealt); Banker draws by standard Baccarat tableau.</li>
                    <li><strong>Win:</strong> Closest hand total mod 10 to 9 wins (10s &amp; face cards count 0; Ace = 1).</li>
                  </ol>
                </div>

                {/* 2. WHAT EACH THING DOES */}
                <div className="bg-[#092415] p-3.5 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">2. What Each Spot &amp; Side Bet Does</div>
                  <ul className="text-emerald-100/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-blue-300">Player:</strong> Pays {isAdvantage ? '1:1 (Natural 9 pays 3:2)' : '1:1'}. Pushes on Tie.</li>
                    <li><strong className="text-red-300">Banker:</strong> Pays {isAdvantage ? '1:1 (No commission · Natural 8 pays 3:2)' : isRigged ? '0.95:1 (win on 6 pays 1:2, win on 7 pushes)' : '0.95:1 (5% commission)'}. Pushes on Tie.</li>
                    <li><strong className="text-amber-300">Tie:</strong> Pays {isRigged ? '7:1' : isUnfair ? '8:1' : '9:1'}.</li>
                    <li><strong className="text-amber-300">5 Treasures:</strong> Fortune 7 (Banker 3-card 7), Panda 8 (Player 3-card 8), Heavenly 9 (3-card 9), Blazing 7s (same-card 7-7 tie), and Cover All (wins if any treasure hits).</li>
                    <li><strong className="text-amber-300">Dragon Bonus:</strong> Natural win (1:1) or non-natural win by 4–9 points (up to 30:1){isAdvantage ? '; win by 3 pushes' : ''}.</li>
                    <li><strong className="text-amber-300">Pairs:</strong> Player Pair, Banker Pair, Either Pair ({isAdvantage ? 'evaluated across full 3-card hand' : 'first 2 cards'}), &amp; Perfect Pair (suited pair).</li>
                  </ul>
                </div>

                {/* 3. TABLE LIMITS & RULES */}
                <div className="bg-[#092415] p-3 rounded-xl border border-emerald-700/60 font-mono space-y-1">
                  <div className="text-amber-300 font-bold text-xs">{currentBaccaratTier.name} ({money(currentBaccaratTier.minBet)}-{money(currentBaccaratTier.maxBet)})</div>
                  <div>Main Bets (Player / Banker / Tie): <span className="text-amber-400 font-bold">{money(currentBaccaratTier.minBet)}</span> – <span className="text-amber-400 font-bold">{money(currentBaccaratTier.maxBet)}</span></div>
                  <div>Cover All Max: <span className="text-amber-400 font-bold">{money(getBaccaratSideBetMax('coverAll', currentBaccaratTier))}</span> · Panda 8 / Heavenly 9 / Dragon Bonus / P-B-Either Pair Max: <span className="text-amber-400 font-bold">{money(getBaccaratSideBetMax('panda8', currentBaccaratTier))}</span></div>
                  <div>Fortune 7 / Blazing 7s Max: <span className="text-amber-400 font-bold">{money(getBaccaratSideBetMax('blazing7s', currentBaccaratTier))}</span> · Perfect Pair Max: <span className="text-amber-400 font-bold">{money(getBaccaratSideBetMax('perfectPair', currentBaccaratTier))}</span></div>
                  <div>Shoe: 8 Decks · Chips: {currentBaccaratTier.chips.map((c) => money(c)).join(', ')}</div>
                </div>
              </div>
            ) : activeGame === 'ultimateth' ? (
              <div className="space-y-3.5 text-xs">
                {/* 1. HOW TO PLAY */}
                <div className="bg-[#0b2416] p-3.5 rounded-xl border border-emerald-700/60 space-y-2">
                  <div className="text-emerald-300 font-bold text-sm uppercase tracking-wide">1. How to Play (Game Loop)</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-emerald-100/90 leading-relaxed font-sans">
                    <li><strong>Place Ante &amp; Blind:</strong> Place mandatory equal bets on Ante and Blind (plus optional Trips).</li>
                    <li><strong>Deal:</strong> You receive 2 hole cards face up; 5 community cards and 2 dealer cards are face down.</li>
                    <li><strong>Pre-Flop:</strong> Check or bet 3x/4x Ante on Play.</li>
                    <li><strong>Flop:</strong> 3 community cards revealed. If you haven't bet Play, {isAdvantage ? 'Check, bet 2x or bet 3x Ante' : 'Check or bet 2x Ante'}.</li>
                    {isAdvantage && <li><strong>Turn (Advantage):</strong> If you checked the flop, the 4th community card is revealed. Check or bet 2x Ante.</li>}
                    <li><strong>River:</strong> {isAdvantage ? '5th community card revealed.' : 'Final 2 community cards revealed.'} Bet 1x Ante or Fold.</li>
                    <li><strong>Showdown:</strong> Dealer qualifies with {isRigged ? 'Pair of 4s or better' : 'Pair or better'}. Beat dealer to win Play 1:1; Ante pays 1:1 if dealer qualifies (pushes otherwise); Blind pays on qualifying hands ({isRigged ? 'Flush+' : 'Straight+'}).</li>
                  </ol>
                </div>

                {/* 2. WHAT EACH THING DOES */}
                <div className="bg-[#0b2416] p-3.5 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-emerald-300 font-bold text-sm uppercase tracking-wide">2. What Each Spot &amp; Button Does</div>
                  <ul className="text-emerald-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Ante &amp; Blind:</strong> Equal starting wagers.</li>
                    <li><strong className="text-amber-300">Play (4x/3x/2x/1x):</strong> Action bet to challenge dealer. Earlier bets offer higher multipliers!</li>
                    <li><strong className="text-amber-300">Trips:</strong> Side bet paying up to 50:1 on your best 5 cards regardless of dealer hand.</li>
                  </ul>
                </div>

                {/* 3. TABLE LIMITS & RULES */}
                <div className="bg-[#0b2416] p-3 rounded-xl border border-emerald-700/60 font-mono space-y-1">
                  <div className="text-emerald-300 font-bold text-xs">{currentUthTier.name} ({money(currentUthTier.minBet)}-{money(currentUthTier.maxBet)})</div>
                  <div>Min Ante: <span className="text-amber-400 font-bold">{money(currentUthTier.minBet)}</span> · Max: <span className="text-amber-400 font-bold">{money(currentUthTier.maxBet)}</span></div>
                  <div>Dealer Qualifies: <span className="text-emerald-300 font-bold">{isRigged ? 'Pair of 4s or better' : 'Pair or better'}</span></div>
                </div>
              </div>
            ) : activeGame === 'videopoker' ? (
              <div className="space-y-3.5 text-xs">
                {/* 1. HOW TO PLAY */}
                <div className="bg-[#0b0e26] p-3.5 rounded-xl border border-indigo-700/60 space-y-2">
                  <div className="text-indigo-300 font-bold text-sm uppercase tracking-wide">1. How to Play (Game Loop)</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-indigo-100/90 leading-relaxed font-sans">
                    <li><strong>Choose Coins:</strong> Select coin tier and choose 1 to 5 Coins (Bet 5 Max Coins to unlock the {isRigged ? '2,000' : '4,000'}-coin Royal Flush jackpot).</li>
                    <li><strong>Deal:</strong> Tap <em>Deal [Enter / Space]</em> to receive 5 cards from a fresh 52-card deck.</li>
                    <li><strong>Hold:</strong> Tap cards to HOLD [keys 1–5]. Discarded cards are permanently removed.</li>
                    <li><strong>Draw:</strong> Tap <em>Draw [Enter / Space]</em>. Replacements are dealt from the remaining deck.</li>
                    <li><strong>Payout:</strong> Final 5-card hand pays FOR 1 based on the active coin paytable.</li>
                  </ol>
                </div>

                {/* 2. WHAT EACH THING DOES */}
                <div className="bg-[#0b0e26] p-3.5 rounded-xl border border-indigo-700/60 space-y-1.5">
                  <div className="text-indigo-300 font-bold text-sm uppercase tracking-wide">2. What Each Spot &amp; Button Does</div>
                  <ul className="text-indigo-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Bet 1 / Bet Max (5):</strong> Sets coin wager level.</li>
                    <li><strong className="text-amber-300">Hold Buttons:</strong> Toggles hold lock on individual cards.</li>
                    <li><strong className="text-amber-300">Deal / Draw:</strong> Begins hand or draws replacements.</li>
                  </ul>
                </div>

                {/* 3. TABLE LIMITS & RULES */}
                <div className="bg-[#0b0e26] p-3 rounded-xl border border-indigo-700/60 font-mono space-y-1">
                  <div className="text-indigo-300 font-bold text-xs">{currentVpTier.name} (Coin: {money(currentVpTier.coinValue)})</div>
                  <div>Wager (1–5 Coins): <span className="text-amber-400 font-bold">{money(currentVpTier.coinValue)} – {money((currentVpTier.coinValue * 5))}</span></div>
                  <div>Game: <span className="text-indigo-300 font-bold">{isAdvantage ? '9/6 Jacks or Better + Joker' : isRigged ? '6/5 Queens or Better (Rigged)' : isUnfair ? '8/5 Jacks or Better (Unfair)' : '9/6 Jacks or Better (Full Pay)'}</span></div>
                </div>
              </div>
            ) : activeGame === 'paigow' ? (
              <div className="space-y-3.5 text-xs">
                {/* 1. HOW TO PLAY */}
                <div className="bg-[#061f16] p-3.5 rounded-xl border border-emerald-700/60 space-y-2">
                  <div className="text-emerald-300 font-bold text-sm uppercase tracking-wide">1. How to Play (Game Loop)</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-emerald-100/90 leading-relaxed font-sans">
                    <li><strong>Place Wagers:</strong> Bet on Main (plus optional Ace-High and Fortune Bonus).</li>
                    <li><strong>Deal:</strong> Dealer receives 7 cards face up and splits per House Way into 5-card High and 2-card Low.</li>
                    <li><strong>Dealer Auto-Push:</strong> If dealer's hand is {isRigged ? 'Ace-High, King-High, or Queen-High' : isUnfair ? 'Ace-High or King-High' : 'strictly Ace-High'}, Main bets push automatically!</li>
                    <li><strong>Set Player Cards:</strong> Split your 7 cards into a 5-card High and 2-card Low hand (High must beat Low; otherwise Foul).</li>
                    <li><strong>Showdown:</strong> Beat both dealer hands to win 1:1 with 0% commission. Win one and lose one pushes. Exact rank ties ("Copies") go to {isAdvantage ? 'the player' : 'the dealer'}.</li>
                  </ol>
                </div>

                {/* 2. WHAT EACH THING DOES */}
                <div className="bg-[#061f16] p-3.5 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-emerald-300 font-bold text-sm uppercase tracking-wide">2. What Each Spot &amp; Button Does</div>
                  <ul className="text-emerald-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Main Bet:</strong> 1:1 payout with no 5% commission.</li>
                    <li><strong className="text-amber-300">House Way:</strong> Automatically splits your cards per casino dealer rules.</li>
                    <li><strong className="text-amber-300">Ace-High Side Bet:</strong> Pays up to {isUnfair ? '30:1' : '40:1'} when dealer pushes with Ace-High.</li>
                    <li><strong className="text-amber-300">Fortune Bonus:</strong> Pays up to {isRigged ? '2,500:1' : isUnfair ? '4,000:1' : '5,000:1'} on your 7 cards.</li>
                  </ul>
                </div>

                {/* 3. TABLE LIMITS & RULES */}
                <div className="bg-[#061f16] p-3 rounded-xl border border-emerald-700/60 font-mono space-y-1">
                  <div className="text-emerald-300 font-bold text-xs">{currentPgTier.name} ({money(currentPgTier.minBet)}-{money(currentPgTier.maxBet)})</div>
                  <div>Deck: 53 Cards (52 Standard + 1 Semi-Wild Joker) · Joker completes Straight/Flush or acts as Ace.</div>
                  <div>Auto-Push: <span className="text-emerald-300 font-bold">{isRigged ? 'Ace-High, King-High, Queen-High' : isUnfair ? 'Ace-High, King-High' : 'Ace-High only'}</span></div>
                </div>
              </div>
            ) : activeGame === 'mississippistud' ? (
              <div className="space-y-3.5 text-xs">
                {/* 1. HOW TO PLAY */}
                <div className="bg-[#181105] p-3.5 rounded-xl border border-amber-700/60 space-y-2">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">1. How to Play (Game Loop)</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-amber-100/90 leading-relaxed font-sans">
                    <li><strong>Place Ante:</strong> Place your initial Ante wager (plus optional 3 Card Bonus).</li>
                    <li><strong>Deal:</strong> You receive 2 hole cards face up, and 3 community cards face down: 3rd Street, 4th Street, 5th Street.</li>
                    <li><strong>3rd Street:</strong> Bet 1x, 2x, 3x Ante, or Fold.</li>
                    <li><strong>4th Street:</strong> 3rd Street community card flips up. Bet 1x, 2x, 3x Ante, or Fold.</li>
                    <li><strong>5th Street:</strong> 4th Street community card flips up. Bet 1x, 2x, 3x Ante, or Fold.</li>
                    <li><strong>Showdown:</strong> 5th Street community card flips up. All active bets on the table (Ante + 3rd + 4th + 5th) pay at identical odds! Pair of {isRigged ? '9s–Js' : isUnfair ? '7s–10s' : '6s–10s'} push; Pair of {isRigged ? 'Queens+' : 'Jacks+'} wins. 3 Card Bonus resolves on community cards.</li>
                  </ol>
                </div>

                {/* 2. WHAT EACH THING DOES */}
                <div className="bg-[#181105] p-3.5 rounded-xl border border-amber-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">2. What Each Spot &amp; Button Does</div>
                  <ul className="text-amber-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Ante:</strong> Mandatory initial wager.</li>
                    <li><strong className="text-amber-300">Bet 1x / 2x / 3x:</strong> Multiplies your Ante bet on each street.</li>
                    <li><strong className="text-amber-300">Fold:</strong> Forfeits all main wagers placed so far.</li>
                    <li><strong className="text-amber-300">3 Card Bonus:</strong> Evaluated on the 3 community cards (pays up to {isRigged ? '35:1' : '50:1'}).</li>
                  </ul>
                </div>

                {/* 3. TABLE LIMITS & RULES */}
                <div className="bg-[#181105] p-3 rounded-xl border border-amber-700/60 font-mono space-y-1">
                  <div className="text-amber-300 font-bold text-xs">{currentMsTier.name} ({money(currentMsTier.minBet)}-{money(currentMsTier.maxBet)})</div>
                  <div>Min Ante: <span className="text-amber-400 font-bold">{money(currentMsTier.minBet)}</span> · Max: <span className="text-amber-400 font-bold">{money(currentMsTier.maxBet)}</span></div>
                  <div>Push Range: <span className="text-amber-300 font-bold">{isAdvantage ? 'Pair of 10s wins (9s & below lose)' : isRigged ? 'Pair of 9s–Js (Q+ wins, 8s & below lose)' : isUnfair ? 'Pair of 7s–10s (J+ wins, 6s & below lose)' : 'Pair of 6s–10s (J+ wins, 5s & below lose)'}</span></div>
                </div>
              </div>
            ) : activeGame === 'sicbo' ? (
              <div className="space-y-3.5 text-xs">
                {/* 1. HOW TO PLAY */}
                <div className="bg-[#23090f] p-3.5 rounded-xl border border-rose-700/60 space-y-2">
                  <div className="text-rose-300 font-bold text-sm uppercase tracking-wide">1. How to Play (Game Loop)</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-rose-100/90 leading-relaxed font-sans">
                    <li><strong>Place Chips:</strong> Click spots to bet on Small (4–10), Big (11–17), Odd, Even, Doubles, Triples, Two-Dice Combos, Total Sums, or Single Numbers (1–6).</li>
                    <li><strong>Shake Dice:</strong> Tap <em>Shake Dice [Enter / Space]</em>. The dome vibrates and shakes the 3 six-sided dice.</li>
                    <li><strong>Settlement:</strong> Dice settle. Winning outcomes illuminate and pay out per paytable. Losing bets are cleared.</li>
                    <li><strong>Important Rule:</strong> Small, Big, Odd, and Even {isAdvantage ? 'WIN on any Triple' : 'lose on any Triple'} {isRigged ? '(and on any Double as well in rigged mode)' : ''}.</li>
                  </ol>
                </div>

                {/* 2. WHAT EACH THING DOES */}
                <div className="bg-[#23090f] p-3.5 rounded-xl border border-rose-700/60 space-y-1.5">
                  <div className="text-rose-300 font-bold text-sm uppercase tracking-wide">2. What Each Spot &amp; Button Does</div>
                  <ul className="text-rose-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Small (4–10) / Big (11–17):</strong> 1:1 payout. {isAdvantage ? 'Wins on any Triple.' : `Loses on ${isRigged ? 'Double or Triple' : 'Triple'}.`}</li>
                    <li><strong className="text-amber-300">Odd / Even:</strong> 1:1 payout. Loses on {isRigged ? 'Double or Triple' : 'Triple'}.</li>
                    <li><strong className="text-amber-300">Single Numbers (1–6):</strong> 1:1 (1 die), 2:1 (2 dice), {isRigged ? '2:1 (3 dice)' : '3:1 (3 dice)'}.</li>
                    <li><strong className="text-amber-300">Two-Dice Combos:</strong> Pays {isRigged ? '4:1' : isUnfair ? '5:1' : '6:1'} if both numbers appear.</li>
                    <li><strong className="text-amber-300">Doubles &amp; Triples:</strong> Specific Double ({isUnfair ? '8:1' : '11:1'}), Any Triple ({isUnfair ? '24:1' : '30:1'}), Specific Triple ({isUnfair ? '150:1' : '180:1'}).</li>
                    <li><strong className="text-amber-300">Total Sums:</strong> Wager on exact total from 4 to 17 (pays up to {isUnfair ? '50:1' : '60:1'}).</li>
                  </ul>
                </div>

                {/* 3. TABLE LIMITS & RULES */}
                <div className="bg-[#23090f] p-3 rounded-xl border border-rose-700/60 font-mono space-y-1">
                  <div className="text-rose-300 font-bold text-xs">{currentSicboTier.name} ({money(currentSicboTier.minBet)}-{money(currentSicboTier.maxBet)})</div>
                  <div>Min Wager: <span className="text-amber-400 font-bold">{money(currentSicboTier.minBet)}</span> · Max Spot: <span className="text-amber-400 font-bold">{money(currentSicboTier.maxBet)}</span></div>
                  <div>Equipment: 3 Six-Sided Dice in Electronic Shaker · Mode: <span className="text-rose-300 font-bold">{isRigged ? 'Rigged (Combos 4:1, 3-match single 2:1, Small/Big/Odd/Even lose on any Double/Triple)' : isUnfair ? 'Unfair' : 'Fair'}</span></div>
                </div>
              </div>
            ) : activeGame === 'keno' ? (
              <div className="space-y-3.5 text-xs">
                {/* 1. HOW TO PLAY */}
                <div className="bg-[#1b0b2d] p-3.5 rounded-xl border border-violet-700/60 space-y-2">
                  <div className="text-violet-300 font-bold text-sm uppercase tracking-wide">1. How to Play (Game Loop)</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-violet-100/90 leading-relaxed font-sans">
                    <li><strong>Pick Spots (1 to 10 Numbers):</strong> Click numbers on the 1–80 grid to select spots (or use Quick Pick 5 / 10).</li>
                    <li><strong>Choose Ticket Wager:</strong> Set your bet per round from the stakes bar.</li>
                    <li><strong>Draw:</strong> Tap <em>Draw Balls [Enter / Space]</em> (or run Autoplay). The machine draws {isRigged ? '18' : '20'} unique balls without replacement.</li>
                    <li><strong>Catches &amp; Payout:</strong> Each matching spot is a "Catch". You are paid based on your catches in the column matching your total picked spots (all payouts are <em>FOR 1</em>).</li>
                  </ol>
                </div>

                {/* 2. WHAT EACH THING DOES */}
                <div className="bg-[#1b0b2d] p-3.5 rounded-xl border border-violet-700/60 space-y-1.5">
                  <div className="text-violet-300 font-bold text-sm uppercase tracking-wide">2. What Each Spot &amp; Button Does</div>
                  <ul className="text-violet-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-violet-300">Number Grid (1–{kenoMaxNumber}):</strong> Click to toggle up to 10 spots.</li>
                    <li><strong className="text-violet-300">Quick Pick 5 / 10:</strong> Randomly selects 5 or 10 numbers.</li>
                    <li><strong className="text-violet-300">Clear Spots:</strong> Clears all selected grid numbers.</li>
                    <li><strong className="text-violet-300">Autoplay (10 / 25 / &infin;):</strong> Runs consecutive draws with optional instant Skip.</li>
                  </ul>
                </div>

                {/* 3. TABLE LIMITS & RULES */}
                <div className="bg-[#1b0b2d] p-3 rounded-xl border border-violet-700/60 font-mono space-y-1">
                  <div className="text-violet-300 font-bold text-xs">{currentKenoTier.name} ({money(currentKenoTier.minBet)}-{money(currentKenoTier.maxBet)})</div>
                  <div>Min Ticket: <span className="text-amber-400 font-bold">{money(currentKenoTier.minBet)}</span> · Max Ticket: <span className="text-amber-400 font-bold">{money(currentKenoTier.maxBet)}</span></div>
                  <div>Draw: <span className="text-violet-300 font-bold">{isRigged ? '18 Balls Drawn (Rigged)' : '20 Balls Drawn'}</span> · Max Jackpot: <span className="text-amber-300 font-bold">{isUnfair ? '5,000' : '10,000'} for 1</span></div>
                </div>
              </div>
            ) : activeGame === 'letitride' ? (
              <div className="space-y-3.5 text-xs">
                {/* 1. HOW TO PLAY */}
                <div className="bg-[#061f18] p-3.5 rounded-xl border border-teal-700/60 space-y-2">
                  <div className="text-teal-300 font-bold text-sm uppercase tracking-wide">1. How to Play (Game Loop)</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-teal-100/90 leading-relaxed font-sans">
                    <li><strong>Place Three Equal Bets:</strong> Set your Bet Per Spot. It places 3 equal wagers on Spot 1, Spot 2, and Spot $ (plus optional 3 Card Bonus). Total initial risk is 3x base wager.</li>
                    <li><strong>Deal:</strong> Tap <em>Deal</em>. You receive 3 hole cards face up, and 2 community cards face down in the center.</li>
                    <li><strong>Decision #1 (After 3 Cards):</strong> Look at your 3 cards. Choose to either <strong>Pull Back #1</strong> (retrieve Bet #1) or <strong>Let It Ride</strong> (leave all 3 bets on table).</li>
                    <li><strong>Decision #2 (After 4 Cards):</strong> Community Card #1 flips up. Choose to either <strong>Pull Back #2</strong> (retrieve Bet #2) or <strong>Let It Ride</strong>. (Note: Spot $ is locked and cannot be pulled back).</li>
                    <li><strong>Showdown:</strong> Community Card #2 flips up. Your final 5-card hand is evaluated. Every remaining active bet on the table (1, 2, or 3 bets) is paid at identical odds! Pair of {isAdvantage ? '8s or Better' : isRigged ? 'Jacks or Better' : '10s or Better'} pays 1:1, up to Royal Flush. 3 Card Bonus resolves on your 3 hole cards.</li>
                  </ol>
                </div>

                {/* 2. WHAT EACH THING DOES */}
                <div className="bg-[#061f18] p-3.5 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-teal-300 font-bold text-sm uppercase tracking-wide">2. What Each Spot &amp; Button Does</div>
                  <ul className="text-teal-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Bet Per Spot (&times;3):</strong> Equal wager on Bet #1, Bet #2, and $ Spot.</li>
                    <li><strong className="text-amber-300">Pull Back Bet #1 / #2:</strong> Takes back your wager, reducing risk when holding a weak hand.</li>
                    <li><strong className="text-amber-300">Let It Ride:</strong> Keeps wager on table to maximize return on strong draws and hands.</li>
                    <li><strong className="text-amber-300">Spot $ (Locked):</strong> Always stays in action to the showdown.</li>
                    <li><strong className="text-amber-300">3 Card Bonus:</strong> Evaluated on your 3 hole cards (pays up to {isRigged ? '30:1' : isUnfair ? '40:1' : '50:1'}).</li>
                  </ul>
                </div>

                {/* 3. TABLE LIMITS & RULES */}
                <div className="bg-[#061f18] p-3 rounded-xl border border-teal-700/60 font-mono space-y-1">
                  <div className="text-teal-300 font-bold text-xs">{currentLirTier.name} ({money(currentLirTier.minBet)}-{money(currentLirTier.maxBet)} per spot)</div>
                  <div>Min Initial Risk: <span className="text-amber-400 font-bold">{money((currentLirTier.minBet * 3))}</span> (3 &times; {money(currentLirTier.minBet)})</div>
                  <div>Minimum Hand to Win: <span className="text-teal-300 font-bold">{isAdvantage ? 'Pair of 8s or Better (1:1)' : isRigged ? 'Pair of Jacks or Better (10s or less lose)' : 'Pair of 10s or Better (1:1)'}</span></div>
                  <div>Top Payout: <span className="text-amber-300 font-bold">Royal Flush {isRigged ? '300:1' : isUnfair ? '500:1' : '1,000:1'}</span></div>
                </div>
              </div>
            ) : activeGame === 'casinowar' ? (
              <div className="space-y-3.5 text-xs">
                <div className="bg-[#1a1206] p-3.5 rounded-xl border border-amber-700/60 space-y-2">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">1. How to Play</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-amber-100/90 leading-relaxed font-sans">
                    <li><strong>Bet:</strong> Place a Main Bet, plus an optional Tie Bet.</li>
                    <li><strong>Deal <Key>Enter</Key>:</strong> One card to you, one card to the dealer. Rank decides the hand; suits never matter.</li>
                    <li><strong>Win or lose:</strong> The higher rank wins 1:1 on the Main Bet.</li>
                    <li><strong>Tie [W / S]:</strong> Your Tie Bet pays {isUnfair && !isRigged ? '9:1' : '10:1'}, then choose Surrender <Key>S</Key> or Go to War<Key>W</Key>.</li>
                  </ol>
                </div>

                <div className="bg-[#1a1206] p-3.5 rounded-xl border border-amber-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">2. Tie Resolution</div>
                  <ul className="list-disc pl-4 text-[11px] text-amber-100/90 space-y-1">
                    <li><strong>Surrender:</strong> {isRigged ? 'You forfeit 75% of the Main Bet.' : isUnfair ? 'Not available in Unfair mode.' : 'You forfeit half of the Main Bet.'}</li>
                    <li><strong>Go to War:</strong> Match your Main Bet as a raise; three cards are burnt, then one fresh card to each side.</li>
                    <li><strong>War win:</strong> {isRigged ? 'Raise pays 1:2 and the Main Bet pushes.' : 'Raise pays 1:1 and the Main Bet pushes.'}</li>
                    <li><strong>War tie:</strong> {isUnfair ? 'The dealer wins the war.' : isAdvantage ? 'The raise is paid with a 25% bonus and the Main Bet pushes.' : 'The raise is paid and the Main Bet pushes.'}</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 font-mono space-y-1">
                  <div className="text-emerald-300 font-bold text-xs">{currentWarTier.name} ({money(currentWarTier.minBet)}-{money(currentWarTier.maxBet)})</div>
                  <div>Main Bet: <span className="text-amber-400 font-bold">{money(currentWarTier.minBet)}</span> – <span className="text-amber-400 font-bold">{money(currentWarTier.maxBet)}</span></div>
                  <div>Tie Bet: <span className="text-cyan-300 font-bold">{money(currentWarTier.minBet)}</span> – <span className="text-cyan-300 font-bold">{money(currentWarTier.maxBet)}</span></div>
                  <div>Deck: <span className="text-emerald-300 font-bold">{isUnfair || isRigged ? '8 decks' : '6 decks'}</span></div>
                </div>
              </div>
            ) : activeGame === 'djwild' ? (
              <div className="space-y-3.5 text-xs">
                <div className="bg-[#0a1330] p-3.5 rounded-xl border border-blue-700/60 space-y-2">
                  <div className="text-blue-300 font-bold text-sm uppercase tracking-wide">1. How to Play</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-blue-100/90 leading-relaxed font-sans">
                    <li><strong>Bet:</strong> Equal Ante and Blind wagers, plus optional Trips and Two-Way Bad Beat side bets.</li>
                    <li><strong>Deal <Key>Enter</Key>:</strong> You and the dealer each get five cards{isAdvantage ? '; one dealer card is exposed' : ''}. The deck is 53 cards — four wild deuces plus a joker{isAdvantage ? ' (a second joker is added)' : isRigged ? ' (no joker in Rigged)' : ''}.</li>
                    <li><strong>Play <Key>P</Key> or Fold <Key>F</Key>:</strong> Play costs exactly 2x the Ante. Fold forfeits the Ante and Blind (side bets still settle).</li>
                    <li><strong>Showdown:</strong> The dealer always qualifies. Win and Ante + Play pay 1:1 while the Blind pays its paytable (or pushes below a Straight). Lose and all three lose. An exact tie pushes all three{isRigged ? ' — Rigged: ties go to the dealer' : ''}.</li>
                  </ol>
                </div>

                <div className="bg-[#0a1330] p-3.5 rounded-xl border border-blue-700/60 space-y-1">
                  <div className="text-blue-300 font-bold text-sm uppercase tracking-wide">2. Hand Rankings</div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px] font-mono text-blue-100/90">
                    <span>1. Five Wilds</span><span>2. Royal Flush</span>
                    <span>3. Five of a Kind</span><span>4. Straight Flush</span>
                    <span>5. Four of a Kind</span><span>6. Full House</span>
                    <span>7. Flush</span><span>8. Straight</span>
                    <span>9. Three of a Kind</span><span>10. Two Pair</span>
                    <span>11. Pair</span><span>12. High Card</span>
                  </div>
                </div>

                <div className="bg-[#0a1330] p-3.5 rounded-xl border border-blue-700/60 space-y-1.5">
                  <div className="text-blue-300 font-bold text-sm uppercase tracking-wide">3. Paytables</div>
                  <div className="text-[11px] font-mono text-blue-100/90">
                    <div className="text-blue-200 font-bold">Blind (win only)</div>
                    <div>Five Wilds 1,000:1 · Royal {isUnfair && !isRigged ? '25' : '50'}:1 · Five of a Kind {isUnfair && !isRigged ? '8' : '10'}:1 · Straight Flush {isUnfair && !isRigged ? '6' : '9'}:1 · Quads {isUnfair && !isRigged ? '3' : '4'}:1</div>
                    <div>{isRigged ? 'Rigged: Full House or lower pushes.' : isUnfair ? 'Full House 2:1 · Flush 1:1 · Straight pushes.' : 'Full House 3:1 · Flush 2:1 · Straight 1:1 · Three of a Kind or lower pushes.'}</div>
                  </div>
                  <div className="text-[11px] font-mono text-blue-100/90">
                    <div className="text-blue-200 font-bold">Trips (always pays, naturals pay more)</div>
                    <div>Five Wilds 2,000:1 · Royal 90:1 (natural 1,000) · Five of a Kind 70:1 · Straight Flush 25:1 (natural 200) · Quads 6:1 (natural 60) · Full House 5:1 (natural 30) · Flush 4:1 (natural 25) · Straight 3:1 (natural 20) · Trips 1:1 (natural 6).</div>
                  </div>
                  <div className="text-[11px] font-mono text-blue-100/90">
                    <div className="text-blue-200 font-bold">Two-Way Bad Beat</div>
                    <div>Wins when the loser holds Three of a Kind or better: Royal / Five of a Kind 10,000:1 · Straight Flush 5,000:1 · Quads 500:1 · Full House 400:1 · Flush 300:1 · Straight 100:1 · Trips 9:1. Ties lose.</div>
                  </div>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 font-mono space-y-1">
                  <div className="text-blue-300 font-bold text-xs">{currentDjTier.name} ({money(currentDjTier.minBet)}-{money(currentDjTier.maxBet)})</div>
                  <div>Ante / Blind: <span className="text-amber-400 font-bold">{money(currentDjTier.minBet)}</span> – <span className="text-amber-400 font-bold">{money(currentDjTier.maxBet)}</span> · Play: 2x Ante</div>
                  <div>Trips max: <span className="text-blue-300 font-bold">{money(djSideMax('trips'))}</span> (50% of table max)</div>
                  <div>Two-Way Bad Beat max: <span className="text-blue-300 font-bold">{money(djSideMax('badBeat'))}</span> (25% of table max)</div>
                  <div>Deck: <span className="text-blue-300 font-bold">{isAdvantage ? '54 cards (2 jokers)' : isRigged ? '52 cards (no joker)' : '53 cards (joker)'}</span></div>
                </div>
              </div>
            ) : activeGame === 'caribbeanstud' ? (
              <div className="space-y-3.5 text-xs">
                <div className="bg-[#071f20] p-3.5 rounded-xl border border-teal-700/60 space-y-2">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">1. How to Play</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-teal-100/90 leading-relaxed font-sans">
                    <li><strong>Place Ante:</strong> Place an Ante wager before the deal.</li>
                    <li><strong>Deal <Key>Enter</Key>:</strong> You receive 5 cards face up; the dealer receives 5 cards with {isAdvantage ? '2 cards' : '1 card'} exposed.</li>
                    <li><strong>Raise <Key>R</Key> or Fold <Key>F</Key>:</strong> Raise exactly <strong>2x</strong> your Ante to play, or Fold to forfeit the Ante.</li>
                    <li><strong>Dealer Qualifies:</strong> Dealer needs {isAdvantage ? 'any Ace-high or better' : isRigged ? 'a pair or better' : 'Ace-King high or better'}. If the dealer does not qualify, Ante pays 1:1 and Raise pushes{isRigged ? ' (under Two Pair loses the Ante)' : ''}.</li>
                    <li><strong>Showdown:</strong> Beat a qualifying dealer to win 1:1 on Ante and up to {isRigged ? '50:1' : isUnfair ? '70:1' : '100:1'} on Raise.</li>
                  </ol>
                </div>

                <div className="bg-[#071f20] p-3.5 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">2. Spots</div>
                  <ul className="text-teal-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Ante:</strong> Mandatory opening wager against the dealer.</li>
                    <li><strong className="text-amber-300">Raise (2x):</strong> Action bet equal to twice your Ante, paid per the Raise Paytable on a qualifying showdown win.</li>
                  </ul>
                </div>

                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 font-mono space-y-1">
                  <div className="text-teal-300 font-bold text-xs">{currentCspTier.name} ({money(currentCspTier.minBet)}–{money(currentCspTier.maxBet)})</div>
                  <div>Ante: <span className="text-amber-400 font-bold">{money(currentCspTier.minBet)}</span> – <span className="text-amber-400 font-bold">{money(currentCspTier.maxBet)}</span></div>
                  <div>Dealer Qualifies: <span className="text-teal-300 font-bold">{isAdvantage ? 'Ace-High+' : isRigged ? 'Pair+' : 'Ace-King High+'}</span></div>
                </div>
              </div>
            ) : activeGame === 'crazy4poker' ? (
              <div className="space-y-3.5 text-xs">
                <div className="bg-[#071f20] p-3.5 rounded-xl border border-teal-700/60 space-y-2">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">1. How to Play</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-teal-100/90 leading-relaxed font-sans">
                    <li><strong>Place Bets:</strong> Place an Ante (matched automatically by an equal mandatory Super Bonus), plus optional Queens Up and DiamondZ side bets.</li>
                    <li><strong>Deal <Key>Enter</Key>:</strong> Both you and the dealer receive 5 cards; your best 4-card poker hand counts.</li>
                    <li><strong>Play <Key>1</Key>–<Key>3</Key> / <Key>P</Key> or Fold <Key>F</Key>:</strong> Bet 1x Ante on any hand, or up to {isRigged ? '2x (Two Pair+)' : isUnfair ? '3x (Two Pair+)' : '3x (Pair of Aces+)'}.</li>
                    <li><strong>Dealer Qualifies:</strong> Dealer needs {isRigged ? 'Ace-high' : 'King-high'} or better. If dealer does not qualify, Play pays 1:1 and Ante pushes.</li>
                    <li><strong>Showdown:</strong> Beat the dealer to win 1:1 on Ante and Play. Super Bonus pays up to {isUnfair ? '100:1' : '200:1'} on Straight+ even if the dealer wins. DiamondZ pays on total diamonds across all 10 cards.</li>
                  </ol>
                </div>

                <div className="bg-[#071f20] p-3.5 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">2. Spots &amp; Side Bets</div>
                  <ul className="text-teal-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Ante &amp; Super Bonus:</strong> Mandatory equal bets; Super Bonus pays Straight+ on your 4-card hand.</li>
                    <li><strong className="text-amber-300">Queens Up:</strong> Optional side bet paying on Pair of Queens or better (up to 50:1).</li>
                    <li><strong className="text-amber-300">DiamondZ:</strong> Counts diamond cards across all 10 dealt cards (your 5 + dealer&apos;s 5). 4+ diamonds wins up to 1,000{isRigged ? ' for 1' : ':1'}{isAdvantage ? '; 3 diamonds pushes with A♦ or K♦' : ''}.</li>
                  </ul>
                </div>

                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 font-mono space-y-1">
                  <div className="text-teal-300 font-bold text-xs">{currentC4Tier.name} ({money(currentC4Tier.minBet)}–{money(currentC4Tier.maxBet)})</div>
                  <div>Ante &amp; Super Bonus: <span className="text-amber-400 font-bold">{money(currentC4Tier.minBet)}</span> – <span className="text-amber-400 font-bold">{money(currentC4Tier.maxBet)}</span> · Queens Up &amp; DiamondZ Max: <span className="text-amber-400 font-bold">{money(c4QueensUpMax)}</span></div>
                  <div>Dealer Qualifies: <span className="text-teal-300 font-bold">{isRigged ? 'Ace-High+' : 'King-High+'}</span></div>
                </div>
              </div>
            ) : activeGame === 'highcardflush' ? (
              <div className="space-y-3.5 text-xs">
                <div className="bg-[#071f20] p-3.5 rounded-xl border border-sky-700/60 space-y-2">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">1. How to Play</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-sky-100/90 leading-relaxed font-sans">
                    <li><strong>Place Bets:</strong> Place an Ante wager, plus optional <strong>Flush Bonus</strong> and <strong>Straight Flush Bonus</strong> side bets.</li>
                    <li><strong>Deal <Key>Enter</Key>:</strong> You and the dealer each receive 7 cards. Only your longest flush (most cards of one suit) counts.</li>
                    <li><strong>Raise <Key>R</Key> / <Key>1</Key>–<Key>4</Key> or Fold <Key>F</Key>:</strong> Raise up to {isRigged ? '1x on any hand' : isUnfair ? '2x with a 5+ card flush (1x otherwise)' : isAdvantage ? '2x (4 cards), 3x (5 cards), or 4x (6–7 cards)' : '2x (5 cards) or 3x (6–7 cards)'}, or Fold to forfeit Ante and bonuses.</li>
                    <li><strong>Dealer Qualifies:</strong> Dealer needs {getHcfQualifyLabel({ isAdvantage, isUnfair, isRigged })}. {isRigged ? 'On No Qualify, beating the dealer pushes Ante & Raise.' : 'On No Qualify, Ante pays 1:1 and Raise pushes.'}</li>
                    <li><strong>Showdown:</strong> Longest flush wins (ties broken by highest ranks in that suit); winning Ante &amp; Raise both pay 1:1.</li>
                  </ol>
                </div>

                <div className="bg-[#071f20] p-3.5 rounded-xl border border-sky-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm uppercase tracking-wide">2. Bonus Side Bets</div>
                  <ul className="text-sky-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Flush Bonus:</strong> Pays on a 4-card (1:1) up to 7-card (300:1) flush in your 7 cards.</li>
                    <li><strong className="text-amber-300">Straight Flush Bonus:</strong> Pays on a 3-card (7:1) up to 7-card (8,000:1) straight flush.</li>
                  </ul>
                </div>

                <div className="bg-[#071f20] p-3 rounded-xl border border-sky-700/60 font-mono space-y-1">
                  <div className="text-sky-300 font-bold text-xs">{currentHcfTier.name} ({money(currentHcfTier.minBet)}–{money(currentHcfTier.maxBet)})</div>
                  <div>Ante: <span className="text-amber-400 font-bold">{money(currentHcfTier.minBet)}</span> – <span className="text-amber-400 font-bold">{money(currentHcfTier.maxBet)}</span></div>
                  <div>Flush Bonus Max: <span className="text-amber-400 font-bold">{money(sideBetCap(currentHcfTier, 50))}</span> · SF Bonus Max: <span className="text-amber-400 font-bold">{money(sideBetCap(currentHcfTier, 25))}</span></div>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5 text-xs">
                {/* 1. HOW TO PLAY */}
                <div className="bg-[#071f20] p-3.5 rounded-xl border border-teal-700/60 space-y-2">
                  <div className="text-teal-300 font-bold text-sm uppercase tracking-wide">1. How to Play (Game Loop)</div>
                  <ol className="list-decimal pl-4 space-y-1 text-[11px] text-teal-100/90 leading-relaxed font-sans">
                    <li><strong>Place Bets:</strong> Wager on Ante (and optional Pair Plus and 6-Card Bonus side bets).</li>
                    <li><strong>Deal:</strong> You receive 3 cards face up; dealer receives 3 cards face down.</li>
                    <li><strong>Play or Fold:</strong> Place Play (equal to Ante) to challenge dealer, or Fold to forfeit Ante (side bets still resolve!).</li>
                    <li><strong>Dealer Qualification:</strong> Dealer qualifies with {isRigged ? 'King-high or better' : 'Queen-high or better'}. If dealer doesn't qualify, Ante pays 1:1 and Play pushes. If dealer qualifies and you win, both Ante and Play pay 1:1.</li>
                    <li><strong>Ante Bonus:</strong> Automatically pays on Straight (1:1), Trips (4:1), or Straight Flush (5:1) whenever you place the Play bet.</li>
                  </ol>
                </div>

                {/* 2. WHAT EACH THING DOES */}
                <div className="bg-[#071f20] p-3.5 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-teal-300 font-bold text-sm uppercase tracking-wide">2. What Each Spot &amp; Button Does</div>
                  <ul className="text-teal-200/90 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-teal-300">Ante &amp; Play:</strong> Base game bets against the dealer.</li>
                    <li><strong className="text-teal-300">Pair Plus:</strong> Side bet on your 3 cards (pays on Pair or better up to {isRigged ? '30:1' : isUnfair ? '40:1' : '50:1'}).</li>
                    <li><strong className="text-teal-300">6-Card Bonus:</strong> Combines your 3 cards and dealer's 3 cards (pays up to {isRigged ? '500:1' : '1,000:1'}).</li>
                  </ul>
                </div>

                {/* 3. TABLE LIMITS & RULES */}
                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 font-mono space-y-1">
                  <div className="text-teal-300 font-bold text-xs">{currentTcpTier.name} ({money(currentTcpTier.minBet)}-{money(currentTcpTier.maxBet)})</div>
                  <div>Min Ante: <span className="text-amber-400 font-bold">{money(currentTcpTier.minBet)}</span> · Max: <span className="text-amber-400 font-bold">{money(currentTcpTier.maxBet)}</span></div>
                  <div>Dealer Qualifies: <span className="text-teal-300 font-bold">{isRigged ? 'King-High or better' : 'Queen-High or better'}</span></div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowBettingLimitsModal(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs cursor-pointer shadow"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* SIDE BET RULES MODAL POPUP */}
      {showSideBetRulesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#0c2214] border-2 border-amber-500/80 rounded-3xl w-full max-w-xl p-6 shadow-2xl space-y-4 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowSideBetRulesModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 text-amber-300 font-black text-lg border-b border-emerald-800 pb-2">
              <HelpCircle size={20} />
              <span>
                {GAME_DISPLAY_NAMES[activeGame] || 'Game'} Paytables &amp; Payouts
              </span>
            </div>

            {activeGame === 'keno' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#150826] p-3 rounded-xl border border-violet-700/60 space-y-2 overflow-x-auto">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-amber-300 font-bold text-sm">
                      {isRigged ? 'Rigged Rules Paytable (18 Balls Drawn)' : isUnfair ? 'Unfair Rules Paytable' : 'Fair Rules Paytable'}
                    </span>
                    <span className="text-[10px] font-mono text-violet-300">All payouts FOR 1</span>
                  </div>
                  <table className="w-full text-[10px] font-mono text-right border-collapse">
                    <thead>
                      <tr className="border-b border-violet-800/80 text-violet-300">
                        <th className="py-1 pr-2 text-left font-sans">Hits</th>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((sp) => (
                          <th key={`kph-${sp}`} className="py-1 px-1 text-center">{sp}S</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-violet-900/40">
                      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((hits) => {
                        const t = isUnfair ? KENO_PAYOUTS_UNFAIR : KENO_PAYOUTS_FAIR;
                        return (
                          <tr key={`kpr-${hits}`}>
                            <td className="py-1 pr-2 text-left font-bold text-slate-300">{hits}</td>
                            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((sp) => {
                              const val = t[sp]?.[hits];
                              return (
                                <td key={`kpc-${hits}-${sp}`} className={`py-1 px-1 text-center ${val ? 'text-amber-300 font-bold' : 'text-slate-600'}`}>
                                  {hits > sp ? '' : val ? money(val) : '—'}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : activeGame === 'doubledownmadness' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#101215] p-3 rounded-xl border border-slate-600/70 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main Game</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Suited Blackjack:</strong> {ddmRatio(ddmTableRules.bjSuited)}</li>
                    <li><strong className="text-amber-300">Unsuited Blackjack:</strong> {ddmRatio(ddmTableRules.bjUnsuited)}</li>
                    <li><strong className="text-amber-300">Winning Hand:</strong> 1:1 on the full stake, doubles included</li>
                    <li><strong className="text-amber-300">Dealer {ddmTableRules.pushTotals.join(' & ')}:</strong> Main wager and doubles push{isAdvantage ? ' (22 only when the dealer hand is suited)' : ''}</li>
                    <li><strong className="text-amber-300">Doubles Per Hand:</strong> {ddmTableRules.maxDoubles === Infinity ? 'Unlimited' : ddmTableRules.maxDoubles}</li>
                    {ddmTableRules.noDoubleHard9 && <li><strong className="text-amber-300">Hard 9:</strong> No double down</li>}
                    {ddmTableRules.charlie && <li><strong className="text-amber-300">5-Card Charlie:</strong> Automatic win</li>}
                  </ul>
                </div>
                <div className="bg-[#101215] p-3 rounded-xl border border-slate-600/70 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Push 22 — {ddmTableRules.push22Pay}:1{isAdvantage ? ' (22 or 23)' : ''}</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li>Max bet {money(sideBetCap(currentBjTier, 25))} · dealer plays out even if you bust or have blackjack</li>
                  </ul>
                </div>
                <div className="bg-[#101215] p-3 rounded-xl border border-slate-600/70 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. Matchmaker Madness (Your Card + Dealer Upcard)</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>Suited Aces:</strong> {isRigged && !isAdvantage ? '30' : isUnfair && !isAdvantage ? '40' : '50'}:1</li>
                    <li><strong>Suited Pair:</strong> {isRigged && !isAdvantage ? '8' : isUnfair && !isAdvantage ? '9' : '10'}:1</li>
                    <li><strong>Unsuited Pair:</strong> {isRigged && !isAdvantage ? '2' : '3'}:1</li>
                    <li><strong>2-Card Flush:</strong> 1:1</li>
                  </ul>
                </div>
                <div className="bg-[#101215] p-3 rounded-xl border border-slate-600/70 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">4. War is Madness</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>Higher Card:</strong> 1:1{isRigged && !isAdvantage ? ' (must win by 2)' : ''}</li>
                    <li><strong>Tie:</strong> {isAdvantage ? 'Pays 1:2' : 'Loses'}</li>
                    <li>{isUnfair && !isAdvantage ? 'Aces are low' : 'Aces high, 2s low'} · max {money(currentBjTier.maxBet)}</li>
                  </ul>
                </div>
                <div className="bg-[#101215] p-3 rounded-xl border border-slate-600/70 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">5. House Money</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>AK Suited:</strong> {isUnfair && !isAdvantage ? '8' : '9'}:1</li>
                    <li><strong>Straight Flush (not A-K):</strong> 4:1</li>
                    <li><strong>Pair:</strong> 3:1</li>
                    <li><strong>Straight:</strong> 1:1</li>
                    <li>Collect the win or press it onto the main bet.</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'roulette' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#1b0808] p-3 rounded-xl border border-red-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Inside Bets</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Straight Up (Single Number):</strong> {isRigged ? '32:1 (Rigged)' : '35:1'}</li>
                    <li><strong className="text-amber-300">Split (2 Adjacent Numbers):</strong> 17:1</li>
                    <li><strong className="text-amber-300">Street / Trio (3 Numbers, incl. 0/00/000 combos):</strong> 11:1</li>
                    <li><strong className="text-amber-300">Corner (4 Numbers at intersection):</strong> 8:1</li>
                    <li><strong className="text-amber-300">Basket / Top Line (0-00-1-2-3 or 000-00-0-1-2):</strong> 6:1</li>
                    <li><strong className="text-amber-300">Six Line / Double Street (6 Numbers):</strong> 5:1</li>
                  </ul>
                </div>

                <div className="bg-[#1b0808] p-3 rounded-xl border border-red-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Outside Bets</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Columns (1st, 2nd, 3rd Col):</strong> 2:1</li>
                    <li><strong className="text-amber-300">Dozens (1st 12 [1–12], 2nd 12 [13–24], 3rd 12 [25–36]):</strong> 2:1</li>
                    <li><strong className="text-amber-300">Red / Black:</strong> 1:1</li>
                    <li><strong className="text-amber-300">Even / Odd:</strong> 1:1</li>
                    <li><strong className="text-amber-300">Low (1–18) / High (19–36):</strong> 1:1</li>
                    <li><strong className="text-emerald-400">Green Spot:</strong> {isRigged ? 'Triple Zero Trio 11:1' : isUnfair ? 'Double Zero Split 17:1' : 'Single Zero 35:1'}</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'baccarat' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#092415] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main Game Bets</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-blue-300">Player:</strong> 1:1{isAdvantage ? ' (Natural 9 pays 3:2)' : ''}</li>
                    <li><strong className="text-red-300">Banker:</strong> {isAdvantage ? '1:1 (No commission · Natural 8 pays 3:2)' : isRigged ? '0.95:1 (Win with 6 pays 1:2; win with 7 pushes)' : '0.95:1 (5% standard commission)'}</li>
                    <li><strong className="text-emerald-300">Tie:</strong> {isRigged ? '7:1' : isUnfair ? '8:1' : '9:1'}</li>
                  </ul>
                </div>

                <div className="bg-[#092415] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. 5 Treasures Side Bets{isAdvantage ? ' (All push on Tie)' : ''}</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Fortune 7 (Banker 3-card 7 win):</strong> {isRigged ? '35:1' : '40:1'}</li>
                    <li><strong className="text-emerald-300">Panda 8 (Player 3-card 8 win):</strong> {isRigged ? '20:1' : '25:1'}</li>
                    <li><strong className="text-cyan-300">Heavenly 9 (3-card 9):</strong> {isRigged ? '8:1 (1 hand) · 50:1 (both) · 9-9 tie loses' : '10:1 (1 hand) · 75:1 (both hands)'}</li>
                    <li><strong className="text-rose-300">Blazing 7s (Same-card 7-7 tie):</strong> {isUnfair ? '40:1 (both 2-card 7s) · 200:1 (both 3-card 7s)' : '50:1 (both 2-card 7s) · 200:1 (both 3-card 7s)'}</li>
                    <li><strong className="text-yellow-300">Cover All (Any treasure wins):</strong> {isRigged ? '5:1 regardless of hits' : isUnfair ? '5:1 (1 hit) · 12:1 (2+ simultaneous hits)' : isAdvantage ? '6:1 (pushes on Tie or any 3-card 6)' : '6:1'}</li>
                  </ul>
                </div>

                <div className="bg-[#092415] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. Dragon Bonus (Player / Banker)</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Win by 9 / 8 / 7 / 6 / 5 / 4:</strong> 30:1 / 10:1 / {isUnfair ? '5:1' : '6:1'} / 4:1 / 2:1 / 1:1</li>
                    <li><strong className="text-amber-300">Natural Winner (8 or 9):</strong> 1:1 · Natural Tie: PUSH</li>
                    {isAdvantage && <li><strong className="text-emerald-300">Win by 3 Points:</strong> PUSH</li>}
                  </ul>
                </div>

                <div className="bg-[#092415] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">4. Pair Side Bets</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Player Pair / Banker Pair (first 2 cards):</strong> {isRigged ? '9:1' : isUnfair ? '10:1' : '11:1'}</li>
                    <li><strong className="text-amber-300">Either Pair ({isAdvantage ? 'any pair in 3-card hand' : 'first 2 cards'}):</strong> 5:1</li>
                    <li><strong className="text-amber-300">Perfect Pair (suited pair, first 2 cards):</strong> 25:1 (1 hand) · 200:1 (both hands)</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'craps' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#081a28] p-3 rounded-xl border border-cyan-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Line Bets &amp; Free/Lay Odds</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-cyan-300">Pass Line / Come:</strong> 1:1{isRigged ? ' (Come-out 2, 3, 7, 12 lose)' : ''}</li>
                    {!isCraplessCraps && <li><strong className="text-cyan-300">Don\'t Pass / Don\'t Come:</strong> 1:1 (Push on 12)</li>}
                    {isRigged ? (
                      <li><strong className="text-rose-300">Free &amp; Laying Odds:</strong> Disabled in Rigged Mode</li>
                    ) : (
                      <>
                        {isCraplessCraps && <li><strong className="text-cyan-300">Taking Odds (2/12):</strong> 6:1 (Max 2.5x line bet)</li>}
                        {isCraplessCraps && <li><strong className="text-cyan-300">Taking Odds (3/11):</strong> 3:1 (Max 3x line bet)</li>}
                        <li><strong className="text-cyan-300">Taking Odds (4/10):</strong> 2:1 (Max 3x line bet)</li>
                        <li><strong className="text-cyan-300">Taking Odds (5/9):</strong> 3:2 (Max 4x line bet)</li>
                        <li><strong className="text-cyan-300">Taking Odds (6/8):</strong> 6:5 (Max 5x line bet)</li>
                        {!isCraplessCraps && <li><strong className="text-cyan-300">Laying Odds (4/10):</strong> 1:2 (Max bet wins 6x line)</li>}
                        {!isCraplessCraps && <li><strong className="text-cyan-300">Laying Odds (5/9):</strong> 2:3 (Max bet wins 6x line)</li>}
                        {!isCraplessCraps && <li><strong className="text-cyan-300">Laying Odds (6/8):</strong> 5:6 (Max bet wins 6x line)</li>}
                      </>
                    )}
                  </ul>
                </div>

                <div className="bg-[#081a28] p-3 rounded-xl border border-cyan-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">
                    {isCraplessCraps ? '2. Place Bets (Crapless 2-12)' : '2. Place Bets (Stays across rolls)'}
                  </div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    {isCraplessCraps && <li><strong className="text-cyan-300">Place 2 / Place 12:</strong> 11:2</li>}
                    {isCraplessCraps && <li><strong className="text-cyan-300">Place 3 / Place 11:</strong> 11:4</li>}
                    <li><strong className="text-cyan-300">Place 4 / Place 10:</strong> 9:5</li>
                    <li><strong className="text-cyan-300">Place 5 / Place 9:</strong> 7:5</li>
                    <li><strong className="text-cyan-300">Place 6 / Place 8:</strong> 7:6</li>
                  </ul>
                </div>

                <div className="bg-[#081a28] p-3 rounded-xl border border-cyan-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. Single-Roll Bets</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-cyan-300">Field (3, 4, 9, 10, 11):</strong> 1:1</li>
                    <li><strong className="text-cyan-300">Field (2):</strong> 2:1</li>
                    <li><strong className="text-cyan-300">Field (12):</strong> {isUnfair ? '2:1' : '3:1'}</li>
                    <li><strong className="text-cyan-300">Any 7:</strong> 4:1</li>
                    <li><strong className="text-cyan-300">Any Craps (2, 3, 12):</strong> 7:1</li>
                    <li><strong className="text-cyan-300">11 or 3:</strong> 15:1</li>
                    <li><strong className="text-cyan-300">2 or 12:</strong> 30:1</li>
                  </ul>
                </div>

                <div className="bg-[#081a28] p-3 rounded-xl border border-cyan-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">4. Hardways &amp; Bonus Bets</div>
                  <ul className="text-slate-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-cyan-300">Hard 4 / Hard 10:</strong> 7:1</li>
                    <li><strong className="text-cyan-300">Hard 6 / Hard 8:</strong> 9:1</li>
                    <li><strong className="text-cyan-300">All Small (2-6 before 7):</strong> 30:1</li>
                    <li><strong className="text-cyan-300">All Tall (8-12 before 7):</strong> 30:1</li>
                    <li><strong className="text-cyan-300">Make \'Em All (2-6 &amp; 8-12 before 7):</strong> 150:1</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'ultimateth' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#0b2416] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main Game (Ante &amp; Play Bets)</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Ante:</strong> 1:1 when dealer qualifies ({isRigged ? 'Pair of 4s or better' : 'Pair or better'}); pushes if dealer doesn\'t qualify</li>
                    <li><strong className="text-amber-300">Play (1x, 2x, 3x, or 4x Ante):</strong> 1:1 when player hand beats dealer</li>
                  </ul>
                </div>

                <div className="bg-[#0b2416] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Blind Bet Payouts (When Player Wins)</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Royal Flush:</strong> {isRigged ? '100:1' : '500:1'}</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> {isRigged ? '25:1' : '50:1'}</li>
                    <li><strong className="text-amber-300">Four of a Kind (Quads):</strong> 10:1</li>
                    <li><strong className="text-amber-300">Full House:</strong> {isRigged ? '2:1' : '3:1'}</li>
                    <li><strong className="text-amber-300">Flush:</strong> {isRigged ? '1:1' : '3:2'}</li>
                    <li><strong className="text-amber-300">Straight:</strong> {isRigged ? 'Push (0)' : '1:1'}</li>
                    <li><strong className="text-amber-300">Less than Straight:</strong> Push (0)</li>
                  </ul>
                </div>

                <div className="bg-[#0b2416] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. Trips Side Bet Payouts</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Royal Flush:</strong> 50:1</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> 40:1</li>
                    <li><strong className="text-amber-300">Four of a Kind (Quads):</strong> 30:1</li>
                    <li><strong className="text-amber-300">Full House:</strong> 8:1</li>
                    <li><strong className="text-amber-300">Flush:</strong> {isRigged ? '5:1' : isUnfair ? '6:1' : '7:1'}</li>
                    <li><strong className="text-amber-300">Straight:</strong> {isRigged ? '4:1' : isUnfair ? '5:1' : '4:1'}</li>
                    <li><strong className="text-amber-300">Three of a Kind (Trips):</strong> {isRigged ? '2:1' : '3:1'}</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'caribbeanstud' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Ante, Raise &amp; Showdown</div>
                  <ul className="text-teal-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Ante:</strong> Placed before the deal.</li>
                    <li><strong className="text-amber-300">Raise:</strong> 2x the Ante to stay in. Fold and the Ante is lost.</li>
                    <li><strong className="text-amber-300">Dealer Qualifies:</strong> {isAdvantage ? 'any Ace-high or better' : isRigged ? 'a pair or better' : 'Ace-King high or better'}.</li>
                    <li><strong className="text-amber-300">No Qualify:</strong> Ante pays 1:1 and the 2x Raise pushes{isRigged ? ' (a hand under two pair still loses the Ante)' : ''}.</li>
                    <li><strong className="text-amber-300">Showdown:</strong> Ante pays 1:1; the Raise pays the paytable below.</li>
                    <li><strong className="text-amber-300">Dealer Cards Shown:</strong> {isAdvantage ? 'two' : 'one'} of the dealer&apos;s five cards.</li>
                  </ul>
                </div>
                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Raise Paytable</div>
                  <ul className="text-teal-200 text-[11px] space-y-0.5 list-disc pl-4 font-mono grid grid-cols-2 gap-x-3">
                    {CARIBBEAN_RAISE_ROWS.map((row) => (
                      <li key={row.category}>
                        <strong className="text-amber-300">{row.name}:</strong> {formatCaribbeanPay(getCaribbeanPaytable(isUnfair, isRigged)[row.category] || 0)}
                      </li>
                    ))}
                  </ul>
                  <p className="text-[10px] text-teal-300/70 font-mono">
                    Any winning Pair or High Card pays 1:1 on a qualifying Raise win.
                  </p>
                </div>
              </div>
            ) : activeGame === 'crazy4poker' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Ante, Super Bonus &amp; Play</div>
                  <ul className="text-teal-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Bets:</strong> Equal Ante and Super Bonus; Queens Up and DiamondZ side bets are optional.</li>
                    <li><strong className="text-amber-300">Hands:</strong> Five cards each; the best four-card hand counts.</li>
                    <li><strong className="text-amber-300">Play:</strong> 1x the Ante on any hand, up to 3x with {isUnfair ? 'two pair or better' : 'a pair of Aces or better'}{isRigged ? ' (2x maximum, two pair or better)' : ''}.</li>
                    <li><strong className="text-amber-300">Fold:</strong> Forfeits the Ante and Super Bonus; Queens Up and DiamondZ still settle.</li>
                    <li><strong className="text-amber-300">Dealer Qualifies:</strong> {isRigged ? 'Ace-high' : 'King-high'} or better.</li>
                    <li><strong className="text-amber-300">No Qualify:</strong> Play pays 1:1 and the Ante pushes{isRigged ? ' (the Super Bonus is still lost without a straight)' : ''}.</li>
                    <li><strong className="text-amber-300">Showdown:</strong> Higher four-card hand wins 1:1 on the Ante and Play; ties push.</li>
                  </ul>
                </div>
                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Super Bonus (paid even when the dealer wins)</div>
                  <ul className="text-teal-200 text-[11px] space-y-0.5 list-disc pl-4 font-mono grid grid-cols-2 gap-x-3">
                    {CRAZY4_HAND_ROWS.filter((row) => getCrazy4SuperBonusPaytable(isUnfair)[row.category]).map((row) => (
                      <li key={`c4sb-${row.category}`}>
                        <strong className="text-amber-300">{row.name}:</strong> {getCrazy4SuperBonusPaytable(isUnfair)[row.category]}:1
                      </li>
                    ))}
                    <li><strong className="text-amber-300">Four Aces:</strong> {getCrazy4SuperBonusPaytable(isUnfair).aces}:1</li>
                  </ul>
                  <p className="text-[10px] text-teal-300/70 font-mono">
                    Under a straight it pushes when you beat or tie the dealer or the dealer does not qualify{isRigged ? '; rigged rules lose it on a no-qualify' : ''}.
                  </p>
                </div>
                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. Queens Up Side Bet</div>
                  <ul className="text-teal-200 text-[11px] space-y-0.5 list-disc pl-4 font-mono grid grid-cols-2 gap-x-3">
                    {CRAZY4_HAND_ROWS.filter((row) => row.category >= 1).map((row) => (
                      <li key={`c4qu-${row.category}`}>
                        <strong className="text-amber-300">{row.category === 1 ? 'Pair of Queens+' : row.name}:</strong> {getCrazy4QueensUpPaytable(isUnfair)[row.category]}:1
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">4. DiamondZ Side Bet (10-Card Pool{isRigged ? ' · Paid FOR 1' : ''})</div>
                  <ul className="text-teal-200 text-[11px] space-y-0.5 list-disc pl-4 font-mono grid grid-cols-2 gap-x-3">
                    {CRAZY4_DIAMONDZ_ROWS.map((cnt) => (
                      <li key={`c4dz-${cnt}`}>
                        <strong className="text-amber-300">{cnt} Diamonds:</strong> {getCrazy4DiamondzPaytable({ isUnfair, isRigged })[cnt].toLocaleString('en-US')}{isRigged ? ' for 1' : ':1'}
                      </li>
                    ))}
                    {isAdvantage && (
                      <li><strong className="text-emerald-300">3♦ (w/ A♦ or K♦):</strong> Push</li>
                    )}
                  </ul>
                  <p className="text-[10px] text-teal-300/70 font-mono">
                    Counts all diamonds across your 5 cards and the dealer&apos;s 5 cards combined.
                  </p>
                </div>
              </div>
            ) : activeGame === 'highcardflush' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#071f20] p-3 rounded-xl border border-sky-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main Game (Ante &amp; Raise)</div>
                  <ul className="text-sky-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Dealer Qualifies:</strong> {getHcfQualifyLabel({ isAdvantage, isUnfair, isRigged })}</li>
                    <li><strong className="text-amber-300">Dealer No Qualify:</strong> {isRigged ? 'Ante & Raise push if you beat dealer; Ante loses otherwise' : 'Ante pays 1:1, Raise pushes'}</li>
                    <li><strong className="text-amber-300">Showdown Win:</strong> Ante 1:1 &amp; Raise 1:1</li>
                    <li><strong className="text-amber-300">Exact Tie:</strong> {isRigged ? 'Dealer wins ties' : 'Ante & Raise push'}</li>
                    <li><strong className="text-amber-300">Max Raise:</strong> {isRigged ? '1x on all hands' : isUnfair ? '2x (5+ card flush), 1x (2–4 card)' : isAdvantage ? '4x (6–7 cards), 3x (5 cards), 2x (4 cards), 1x (2–3 cards)' : '3x (6–7 cards), 2x (5 cards), 1x (2–4 cards)'}</li>
                  </ul>
                </div>
                <div className="bg-[#071f20] p-3 rounded-xl border border-sky-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Flush Bonus (Longest Flush in 7 Cards)</div>
                  <ul className="text-sky-200 text-[11px] space-y-0.5 list-disc pl-4 font-mono grid grid-cols-2 gap-x-3">
                    {HCF_FLUSH_BONUS_ROWS.map((row) => (
                      <li key={`hcf-fb-${row.length}`}>
                        <strong className="text-amber-300">{row.length}-Card Flush:</strong> {row.mult.toLocaleString('en-US')}:1
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-[#071f20] p-3 rounded-xl border border-sky-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. Straight Flush Bonus (Longest Straight Flush)</div>
                  <ul className="text-sky-200 text-[11px] space-y-0.5 list-disc pl-4 font-mono grid grid-cols-2 gap-x-3">
                    {HCF_STRAIGHT_FLUSH_ROWS.map((row) => (
                      <li key={`hcf-sfb-${row.length}`}>
                        <strong className="text-amber-300">{row.length}-Card Straight Flush:</strong> {row.mult.toLocaleString('en-US')}:1
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : activeGame === 'threecard' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main Game &amp; Ante Bonus</div>
                  <ul className="text-teal-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Ante:</strong> 1:1 when player beats dealer (pushes if dealer doesn\'t qualify with {isRigged ? 'King-high or better' : 'Queen-high or better'})</li>
                    <li><strong className="text-amber-300">Play:</strong> 1:1 when player beats dealer</li>
                    <li><strong className="text-amber-300">Ante Bonus (Straight Flush):</strong> 5:1</li>
                    <li><strong className="text-amber-300">Ante Bonus (Three of a Kind):</strong> 4:1</li>
                    <li><strong className="text-amber-300">Ante Bonus (Straight):</strong> 1:1</li>
                  </ul>
                </div>

                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Pair Plus (Player\'s 3 Cards)</div>
                  <ul className="text-teal-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Mini Royal (A-K-Q Suited):</strong> {isRigged ? '30:1' : isUnfair ? '40:1' : '50:1'}</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> {isRigged ? '25:1' : isUnfair ? '35:1' : '40:1'}</li>
                    <li><strong className="text-amber-300">Three of a Kind:</strong> {isRigged ? '20:1' : '30:1'}</li>
                    <li><strong className="text-amber-300">Straight:</strong> {isUnfair ? '5:1' : '6:1'}</li>
                    <li><strong className="text-amber-300">Flush:</strong> 3:1</li>
                    <li><strong className="text-amber-300">Pair:</strong> 1:1</li>
                  </ul>
                </div>

                <div className="bg-[#071f20] p-3 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. 6-Card Bonus (Best 5-Card Hand of 6)</div>
                  <ul className="text-teal-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Royal Flush:</strong> {isRigged ? '500:1' : '1,000:1'}</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> {isRigged ? '150:1' : '200:1'}</li>
                    <li><strong className="text-amber-300">Four of a Kind:</strong> {isRigged ? '40:1' : '50:1'}</li>
                    <li><strong className="text-amber-300">Full House:</strong> {isUnfair ? '20:1' : '25:1'}</li>
                    <li><strong className="text-amber-300">Flush:</strong> 15:1</li>
                    <li><strong className="text-amber-300">Straight:</strong> 10:1</li>
                    <li><strong className="text-amber-300">Three of a Kind:</strong> 7:1</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'videopoker' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#0b0e26] p-3 rounded-xl border border-indigo-700/60 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-amber-300 font-bold text-sm">
                      {isRigged ? 'Queens or Better (6/5 Rigged · RF 2,000 Max)' : `Jacks or Better (${isUnfair ? '8/5 Unfair' : '9/6 Full Pay'})`}
                    </span>
                    <span className="text-[10px] font-mono text-indigo-300">All payouts FOR 1</span>
                  </div>
                  <div className="grid grid-cols-6 text-[11px] font-black text-indigo-300 border-b border-indigo-800/80 pb-1 text-right">
                    <span className="text-left">Hand</span>
                    <span>1</span>
                    <span>2</span>
                    <span>3</span>
                    <span>4</span>
                    <span className="text-amber-300">5 MAX</span>
                  </div>
                  <div className="space-y-1 text-[11px] font-mono">
                    {getVpPaytableRows(isUnfair, isRigged).map((row) => (
                      <div key={row.key} className="grid grid-cols-6 text-right items-center">
                        <span className="text-left font-sans font-bold text-slate-200">{row.label}</span>
                        <span>{row.perCoin}</span>
                        <span>{row.perCoin * 2}</span>
                        <span>{row.perCoin * 3}</span>
                        <span>{row.perCoin * 4}</span>
                        <span className="font-black text-amber-300">{money(row.fiveCoin)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : activeGame === 'paigow' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#061f16] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main Game (Commission-Free)</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Win Both Hands:</strong> 1:1 (No 5% commission)</li>
                    <li><strong className="text-amber-300">Split (Win 1, Lose 1):</strong> Push (0)</li>
                    <li><strong className="text-amber-300">Dealer Push Rule:</strong> {isRigged ? 'Dealer automatically pushes on Ace-high, King-high, and Queen-high pai gows' : 'Dealer automatically pushes on Ace-high pai gow'}</li>
                    <li><strong className="text-amber-300">Copies (Exact Ties):</strong> Dealer wins copies</li>
                  </ul>
                </div>

                <div className="bg-[#061f16] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Ace-High Side Bet</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Both Player &amp; Dealer Ace-High:</strong> {isUnfair ? '30:1' : '40:1'}</li>
                    <li><strong className="text-amber-300">Dealer Ace-High (No J, Q, K):</strong> {isRigged ? '10:1' : '15:1'}</li>
                    <li><strong className="text-amber-300">Dealer Ace-High (Any):</strong> {isRigged ? '3:1' : '5:1'}</li>
                  </ul>
                </div>

                <div className="bg-[#061f16] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. Fortune Bonus (Player\'s 7 Cards)</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">7-Card Straight Flush (No Joker):</strong> {isRigged ? '2,500:1' : isUnfair ? '4,000:1' : '5,000:1'}</li>
                    <li><strong className="text-amber-300">Royal Flush + Royal Match (Suited K-Q):</strong> {isRigged ? '1,500:1' : '2,000:1'}</li>
                    <li><strong className="text-amber-300">7-Card Straight Flush (With Joker):</strong> {isRigged ? '800:1' : '1,000:1'}</li>
                    <li><strong className="text-amber-300">Five Aces:</strong> {isRigged ? '300:1' : '400:1'}</li>
                    <li><strong className="text-amber-300">Royal Flush:</strong> {isRigged ? '100:1' : '150:1'}</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> 50:1</li>
                    <li><strong className="text-amber-300">Four of a Kind:</strong> 25:1</li>
                    <li><strong className="text-amber-300">Full House:</strong> 5:1</li>
                    <li><strong className="text-amber-300">Flush:</strong> {isRigged ? '3:1' : '4:1'}</li>
                    <li><strong className="text-amber-300">Three of a Kind:</strong> 3:1</li>
                    <li><strong className="text-amber-300">Straight:</strong> 2:1</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'mississippistud' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#181105] p-3 rounded-xl border border-amber-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main Hand Paytable (All Active Bets)</div>
                  <ul className="text-amber-100 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Royal Flush:</strong> {isRigged ? '200:1' : isUnfair ? '300:1' : '500:1'}</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> {isRigged ? '80:1' : '100:1'}</li>
                    <li><strong className="text-amber-300">Four of a Kind:</strong> {isRigged ? '35:1' : '40:1'}</li>
                    <li><strong className="text-amber-300">Full House:</strong> {isRigged ? '8:1' : '10:1'}</li>
                    <li><strong className="text-amber-300">Flush:</strong> {isRigged ? '5:1' : '6:1'}</li>
                    <li><strong className="text-amber-300">Straight:</strong> 4:1</li>
                    <li><strong className="text-amber-300">Three of a Kind:</strong> 3:1</li>
                    <li><strong className="text-amber-300">Two Pair:</strong> {isRigged ? '3:2' : '2:1'}</li>
                    <li><strong className="text-amber-300">{isRigged ? 'Pair of Q, K, or A' : 'Pair of J, Q, K, or A'}:</strong> 1:1</li>
                    <li><strong className="text-amber-300">Pair of {isRigged ? '9s–Js' : isUnfair ? '7s–10s' : '6s–10s'}:</strong> Push (0)</li>
                    <li><strong className="text-rose-300">Pair of {isRigged ? '2s–8s' : isUnfair ? '2s–6s' : '2s–5s'} / High Card:</strong> Lose</li>
                  </ul>
                </div>

                <div className="bg-[#181105] p-3 rounded-xl border border-amber-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. 3 Card Bonus (3 Community Cards: 3rd St, 4th St, 5th St)</div>
                  <ul className="text-amber-100 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Mini Royal (A-K-Q Suited):</strong> {isRigged ? '35:1' : '50:1'}</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> {isRigged ? '25:1' : '40:1'}</li>
                    <li><strong className="text-amber-300">Three of a Kind:</strong> {isRigged ? '20:1' : '30:1'}</li>
                    <li><strong className="text-amber-300">Straight:</strong> {isRigged ? '5:1' : '6:1'}</li>
                    <li><strong className="text-amber-300">Flush:</strong> 3:1</li>
                    <li><strong className="text-amber-300">Pair:</strong> 1:1</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'letitride' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#061f18] p-3 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main Hand Paytable (Each Remaining Bet)</div>
                  <ul className="text-teal-100 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Royal Flush:</strong> {isRigged ? '300:1' : isUnfair ? '500:1' : '1,000:1'}</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> {isRigged ? '100:1' : '200:1'}</li>
                    <li><strong className="text-amber-300">Four of a Kind:</strong> {isRigged ? '40:1' : '50:1'}</li>
                    <li><strong className="text-amber-300">Full House:</strong> {isRigged ? '8:1' : isUnfair ? '10:1' : '11:1'}</li>
                    <li><strong className="text-amber-300">Flush:</strong> {isRigged ? '6:1' : isUnfair ? '7:1' : '8:1'}</li>
                    <li><strong className="text-amber-300">Straight:</strong> {isRigged ? '4:1' : '5:1'}</li>
                    <li><strong className="text-amber-300">Three of a Kind:</strong> 3:1</li>
                    <li><strong className="text-amber-300">Two Pair:</strong> 2:1</li>
                    <li><strong className="text-amber-300">{isRigged ? 'Pair of Jacks or Better' : 'Pair of 10s or Better'}:</strong> 1:1</li>
                    {isRigged && <li className="text-rose-300 font-bold">Pair of 10s loses in Rigged Mode (requires Jacks or Better to win)</li>}
                  </ul>
                </div>

                <div className="bg-[#061f18] p-3 rounded-xl border border-teal-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. 3 Card Bonus (Player\'s 3 Hole Cards)</div>
                  <ul className="text-teal-100 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Mini Royal (A-K-Q Suited):</strong> {isRigged ? '30:1' : isUnfair ? '40:1' : '50:1'}</li>
                    <li><strong className="text-amber-300">Straight Flush:</strong> {isRigged ? '25:1' : isUnfair ? '30:1' : '40:1'}</li>
                    <li><strong className="text-amber-300">Three of a Kind:</strong> {isRigged ? '20:1' : isUnfair ? '25:1' : '30:1'}</li>
                    <li><strong className="text-amber-300">Straight:</strong> {isRigged ? '5:1' : isUnfair ? '5:1' : '6:1'}</li>
                    <li><strong className="text-amber-300">Flush:</strong> {isRigged ? '2:1' : '3:1'}</li>
                    <li><strong className="text-amber-300">Pair:</strong> 1:1</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'sicbo' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#23090f] p-3 rounded-xl border border-rose-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main &amp; Single-Number Bets</div>
                  <ul className="text-rose-100 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Small (Total 4–10) / Big (11–17):</strong> 1:1 ({isRigged ? 'Loses on any Double or Triple' : 'Loses on any Triple'})</li>
                    <li><strong className="text-amber-300">Odd / Even:</strong> 1:1 ({isRigged ? 'Loses on any Double or Triple' : 'Loses on any Triple'})</li>
                    <li><strong className="text-amber-300">Single Number (1–6):</strong> {isRigged ? '1:1 (1 die), 2:1 (2 dice), 2:1 (3 dice)' : '1:1 (1 die), 2:1 (2 dice), 3:1 (3 dice)'}</li>
                    <li><strong className="text-amber-300">Two-Dice Combo:</strong> {isRigged ? '4:1' : isUnfair ? '5:1' : '6:1'}</li>
                    <li><strong className="text-amber-300">Specific Double (Pair):</strong> {isRigged ? '8:1' : isUnfair ? '8:1' : '11:1'}</li>
                    <li><strong className="text-amber-300">Any Triple:</strong> {isRigged ? '24:1' : isUnfair ? '24:1' : '30:1'}</li>
                    <li><strong className="text-amber-300">Specific Triple:</strong> {isRigged ? '150:1' : isUnfair ? '150:1' : '180:1'}</li>
                  </ul>
                </div>

                <div className="bg-[#23090f] p-3 rounded-xl border border-rose-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Total Sum Bets</div>
                  <ul className="text-rose-100 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Total 4 or 17:</strong> {isRigged ? '50:1' : isUnfair ? '50:1' : '60:1'}</li>
                    <li><strong className="text-amber-300">Total 5 or 16:</strong> {isRigged ? '18:1' : isUnfair ? '18:1' : '30:1'}</li>
                    <li><strong className="text-amber-300">Total 6 or 15:</strong> {isRigged ? '14:1' : isUnfair ? '14:1' : '18:1'}</li>
                    <li><strong className="text-amber-300">Total 7 or 14:</strong> 12:1</li>
                    <li><strong className="text-amber-300">Total 8 or 13:</strong> 8:1</li>
                    <li><strong className="text-amber-300">Total 9, 10, 11, or 12:</strong> 6:1</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'casinowar' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#2b1d0b] p-3 rounded-xl border border-amber-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. The Hand</div>
                  <ul className="text-amber-100 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Deal:</strong> You and the dealer each get one card. Suits never matter, only rank.</li>
                    <li><strong className="text-amber-300">Higher card wins:</strong> Main bet pays 1:1.</li>
                    <li><strong className="text-amber-300">Lower card:</strong> Main bet loses.</li>
                    <li><strong className="text-amber-300">Exact tie:</strong> The Tie bet pays {isUnfair && !isRigged ? '9:1' : '10:1'}; then choose Surrender or Go to War.</li>
                  </ul>
                </div>

                <div className="bg-[#2b1d0b] p-3 rounded-xl border border-amber-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Tie Options</div>
                  <ul className="text-amber-100 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Surrender:</strong> {isRigged ? 'Forfeit 75% of the main bet.' : isUnfair ? 'Not offered in Unfair mode.' : 'Forfeit half the main bet.'}</li>
                    <li><strong className="text-amber-300">Go to War:</strong> Match your main bet as a raise. Three cards are burnt, then one fresh card to each side.</li>
                    <li><strong className="text-amber-300">War win:</strong> {isRigged ? 'Raise pays 1:2, main bet pushes.' : 'Raise pays 1:1, main bet pushes.'}</li>
                    <li><strong className="text-amber-300">War tie:</strong> {isUnfair ? 'Dealer wins the war.' : isAdvantage ? 'Raise is paid with a 25% bonus, main bet pushes.' : 'Raise is paid, main bet pushes.'}</li>
                  </ul>
                </div>

                <div className="bg-[#2b1d0b] p-3 rounded-xl border border-amber-700/60 font-mono space-y-1">
                  <div className="text-amber-300 font-bold text-xs">{currentWarTier.name} ({money(currentWarTier.minBet)}-{money(currentWarTier.maxBet)})</div>
                  <div>Main Bet: <span className="text-amber-400 font-bold">{money(currentWarTier.minBet)}</span> – <span className="text-amber-400 font-bold">{money(currentWarTier.maxBet)}</span></div>
                  <div>Tie Bet max: <span className="text-cyan-300 font-bold">{money(currentWarTier.maxBet)}</span></div>
                  <div>Deck: <span className="text-emerald-300 font-bold">{isUnfair || isRigged ? '8 decks' : '6 decks'}</span></div>
                </div>
              </div>
            ) : activeGame === 'djwild' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#0a1330] p-3 rounded-xl border border-blue-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Ante, Blind &amp; Play</div>
                  <ul className="text-blue-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-blue-300">Ante &amp; Blind:</strong> Equal wagers before the deal; Trips and Two-Way Bad Beat ride along.</li>
                    <li><strong className="text-blue-300">Play:</strong> Exactly 2x the Ante to stay in; Fold forfeits the Ante and the Blind.</li>
                    <li><strong className="text-blue-300">Dealer:</strong> Always qualifies — there is no no-qualify payout.</li>
                    <li><strong className="text-blue-300">Win:</strong> Ante and Play pay 1:1 and the Blind pays its table.</li>
                    <li><strong className="text-blue-300">Wilds:</strong> {isRigged ? 'no joker, deuces are natural' : isAdvantage ? 'all four deuces plus two jokers are wild' : 'all four deuces plus the joker are wild'}.</li>
                    <li><strong className="text-blue-300">Dealer Cards Shown:</strong> {isAdvantage ? 'one before you act' : 'none before you act'}.</li>
                  </ul>
                </div>

                <div className="bg-[#0a1330] p-3 rounded-xl border border-blue-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Blind Bet (paid when you win)</div>
                  <ul className="text-blue-200 text-[11px] space-y-0.5 list-disc pl-4 font-mono grid grid-cols-2 gap-x-3">
                    {DJ_HAND_ROWS.filter((row) => getDjWildBlindPaytable(isUnfair, isRigged)[row.category] !== undefined).map((row) => (
                      <li key={`djblind-${row.category}`}>
                        <strong className="text-blue-300">{row.name}:</strong> {getDjWildBlindPaytable(isUnfair, isRigged)[row.category].toLocaleString('en-US')}:1
                      </li>
                    ))}
                    <li><strong className="text-blue-300">Three of a Kind or lower:</strong> Push</li>
                  </ul>
                </div>

                <div className="bg-[#0a1330] p-3 rounded-xl border border-blue-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. Trips Side Bet (paid regardless of the showdown)</div>
                  <ul className="text-blue-200 text-[11px] space-y-0.5 list-disc pl-4 font-mono grid grid-cols-2 gap-x-3">
                    {DJ_HAND_ROWS.filter((row) => getDjWildTripsPay(row.category)).map((row) => {
                      const pay = getDjWildTripsPay(row.category);
                      return (
                        <li key={`djtrip-${row.category}`}>
                          <strong className="text-blue-300">{row.name}:</strong> {pay.base.toLocaleString('en-US')}:1
                          {pay.natural > 0 ? <span className="text-emerald-300"> (natural {pay.natural.toLocaleString('en-US')}:1)</span> : null}
                        </li>
                      );
                    })}
                  </ul>
                  <p className="text-[10px] text-blue-300/70 font-mono">A natural hand holds no twos and no jokers.</p>
                </div>

                <div className="bg-[#0a1330] p-3 rounded-xl border border-blue-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">4. Two-Way Bad Beat (both hands three of a kind or better)</div>
                  <ul className="text-blue-200 text-[11px] space-y-0.5 list-disc pl-4 font-mono grid grid-cols-2 gap-x-3">
                    {DJ_HAND_ROWS.filter((row) => getDjWildBadBeatPay(row.category) > 0).map((row) => (
                      <li key={`djbb-${row.category}`}>
                        <strong className="text-blue-300">{row.name === 'Royal Flush' || row.name === 'Five of a Kind' ? 'Royal Flush / Five of a Kind' : row.name}:</strong> {getDjWildBadBeatPay(row.category).toLocaleString('en-US')}:1
                      </li>
                    ))}
                    <li><strong className="text-blue-300">Tie:</strong> Loses</li>
                  </ul>
                </div>

                <div className="bg-[#0a1330] p-3 rounded-xl border border-blue-700/60 font-mono space-y-1">
                  <div className="text-amber-300 font-bold text-xs">{currentDjTier.name} ({money(currentDjTier.minBet)}-{money(currentDjTier.maxBet)})</div>
                  <div>Play: <span className="text-blue-300 font-bold">2x Ante</span></div>
                  <div>Trips max: <span className="text-blue-300 font-bold">{money(djSideMax('trips'))}</span> · Two-Way Bad Beat max: <span className="text-blue-300 font-bold">{money(djSideMax('badBeat'))}</span></div>
                  <div>Deck: <span className="text-emerald-300 font-bold">{isRigged ? '52 cards' : isAdvantage ? '54 cards (2 jokers)' : '53 cards (1 joker)'}</span></div>
                </div>
              </div>
            ) : activeGame === 'freebet' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main Hand</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Natural Blackjack:</strong> {isUnfair ? '6:5 (Unfair)' : '3:2'}</li>
                    <li><strong className="text-amber-300">Regular Winning Hand:</strong> 1:1</li>
                    <li><strong className="text-amber-300">Insurance:</strong> 2:1</li>
                    <li><strong className="text-amber-300">Even Money (on BJ vs Ace):</strong> 1:1</li>
                    <li><strong className="text-amber-300">Dealer {isRigged ? '22 & 23' : '22'}:</strong> {isAdvantage ? 'Dealer busts — hands are paid, not pushed' : 'All remaining hands push (a natural still pays 3:2)'}</li>
                    <li><strong className="text-amber-300">Surrender:</strong> Not offered</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Free Bet Tokens</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Free Double:</strong> {isUnfair ? 'hard 10 or 11' : 'hard 9, 10 or 11'} — the house covers the extra wager.</li>
                    <li><strong className="text-amber-300">Free Split:</strong> {isRigged ? 'pairs of 2s–8s only (Aces and 9s must be paid for)' : 'any pair except 10-value cards, plus Aces (resplit to 4 hands)'}</li>
                    <li><strong className="text-amber-300">Win:</strong> pays on your wager and the house token; a loss or push costs only your own wager.</li>
                    <li><strong className="text-amber-300">Deck:</strong> {isAdvantage ? '4 decks' : isUnfair || isRigged ? '8 decks' : '6 decks'}</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. Pot of Gold (tokens in one hand)</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono grid grid-cols-2 gap-x-3">
                    <li><strong>1 token:</strong> 3:1</li>
                    <li><strong>2 tokens:</strong> 10:1</li>
                    <li><strong>3 tokens:</strong> 30:1</li>
                    <li><strong>4 tokens:</strong> 60:1</li>
                    <li><strong>5 tokens:</strong> 100:1</li>
                    <li><strong>6+ tokens:</strong> 300:1</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">4. TriLux</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li>Your two cards plus the dealer upcard make a flush, straight, three of a kind or straight flush: <strong>9:1</strong></li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 font-mono space-y-1">
                  <div className="text-amber-300 font-bold text-xs">{currentBjTier.name} ({money(currentBjTier.minBet)}-{money(currentBjTier.maxBet)})</div>
                  <div>Pot of Gold max: <span className="text-emerald-300 font-bold">{money(getBjSideBetMax('potOfGold', currentBjTier))}</span></div>
                  <div>TriLux max: <span className="text-emerald-300 font-bold">{money(getBjSideBetMax('triLux', currentBjTier))}</span></div>
                </div>
              </div>
            ) : activeGame === 'spanish21' ? (
              <div className="space-y-3 text-xs">
                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main Hand &amp; Special Rules</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Natural Blackjack:</strong> 3:2 ({isRigged ? 'Dealer BJ beats player BJ' : 'Player BJ beats dealer BJ'})</li>
                    <li><strong className="text-amber-300">Player 21:</strong> {isRigged ? 'Pushes vs dealer 21' : 'Always wins against non-natural dealer 21'}</li>
                    <li><strong className="text-amber-300">Regular Winning Hand:</strong> 1:1</li>
                    <li><strong className="text-amber-300">Insurance / Even Money:</strong> 2:1 / 1:1</li>
                    <li><strong className="text-amber-300">Late Surrender:</strong> Recovers 50% of bet</li>
                    <li><strong className="text-amber-300">Double Down Rescue:</strong> {isRigged ? 'Disabled in Rigged mode' : 'Forfeit only your original 1× bet after doubling'}</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Automatic 21 Bonuses (Void if Doubled{isRigged ? ' · Super Bonus Only in Rigged' : ''})</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>5-Card 21:</strong> {isRigged ? '1:1' : '3:2'}</li>
                    <li><strong>6-Card 21:</strong> {isRigged ? '1:1' : '2:1'}</li>
                    <li><strong>7+ Card 21:</strong> {isRigged ? '1:1' : '3:1'}</li>
                    <li><strong>6-7-8 or 7-7-7 (Mixed Suits):</strong> {isRigged ? '1:1' : '3:2'}</li>
                    <li><strong>6-7-8 or 7-7-7 (Suited):</strong> {isRigged ? '1:1' : '2:1'}</li>
                    <li><strong>6-7-8 or 7-7-7 (All Spades):</strong> {isRigged ? '1:1' : '3:1'}</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. Super Bonus (Not Doubled)</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>Suited 7-7-7 in Spades vs Dealer 7 (Bet &lt; 25% of Max):</strong> 10× Table Max ({money(currentBjTier.maxBet * 10)})</li>
                    <li><strong>Suited 7-7-7 in Spades vs Dealer 7 (Bet &ge; {money(sideBetCap(currentBjTier, 25))}):</strong> 50× Table Max ({money(currentBjTier.maxBet * 50)})</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">4. Match the Dealer (Exact Rank vs Dealer Upcard)</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>Unsuited Match (per card):</strong> {isUnfair || isRigged ? '3:1' : '4:1'}</li>
                    <li><strong>Suited Match (per card):</strong> {isUnfair && !isRigged ? '11:1' : '9:1'}</li>
                    <li><strong className="text-emerald-300">Note:</strong> 10s, Jacks, Queens, and Kings only match their exact rank; both initial cards can pay.</li>
                  </ul>
                </div>
              </div>
            ) : activeGame === 'blackjackswitch' ? (() => {
              const smPays = getSuperMatchPays({ isUnfair, isRigged });
              return (
              <div className="space-y-3 text-xs">
                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main Game Payouts</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Natural Blackjack:</strong> {isAdvantage ? '3:2 (Switched BJ counts as natural)' : '1:1 (Switched 21 counts as regular 21)'}</li>
                    <li><strong className="text-amber-300">Regular Winning Hand:</strong> 1:1</li>
                    <li><strong className="text-amber-300">Dealer {isRigged ? '22 & 23' : '22'}:</strong> All non-busted hands push (natural Blackjacks still win)</li>
                    <li><strong className="text-amber-300">Dealer Rule:</strong> {isAdvantage ? 'Stands on all 17s (S17)' : 'Hits soft 17 (H17)'}</li>
                    <li><strong className="text-amber-300">Surrender:</strong> {isAdvantage ? 'Early Surrender recovers 50%' : 'Not offered'}</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Super Match (First 4 Cards Before Switch)</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>Four of a Kind:</strong> {smPays[7]}:1</li>
                    <li><strong>Two Pair:</strong> {smPays[2]}:1</li>
                    <li><strong>Three of a Kind:</strong> {smPays[3]}:1</li>
                    <li><strong>One Pair:</strong> {smPays[1]}:1</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. Push 22 Side Bet</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>Dealer Final Total = 22:</strong> 11:1</li>
                  </ul>
                </div>
              </div>
              );
            })() : (
              <div className="space-y-3 text-xs">
                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">1. Main Hand &amp; Insurance</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong className="text-amber-300">Natural Blackjack:</strong> {isRigged ? '6:5 (Rigged)' : isUnfair ? '6:5 (Unfair)' : '3:2 (Fair)'}</li>
                    <li><strong className="text-amber-300">Regular Winning Hand:</strong> 1:1</li>
                    <li><strong className="text-amber-300">Insurance:</strong> 2:1</li>
                    <li><strong className="text-amber-300">Even Money (on BJ vs Ace):</strong> 1:1</li>
                    <li><strong className="text-amber-300">Surrender:</strong> Recovers 50% of Bet</li>
                    {isRigged ? (
                      <li className="text-rose-300 font-bold">Rigged: Dealer pushes on 22, DAS banned, Double Down only on 10/11</li>
                    ) : isUnfair ? (
                      <li className="text-amber-300 font-bold">Unfair: Dealer wins ties, DAS banned</li>
                    ) : (
                      <li className="text-emerald-300 font-bold">Fair: Dealer hits soft 17, DAS allowed, Double any 2 cards</li>
                    )}
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">2. Perfect Pairs</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>Perfect Pair (Same Rank &amp; Suit):</strong> 25:1</li>
                    <li><strong>Colored Pair (Same Rank &amp; Color):</strong> 12:1</li>
                    <li><strong>Mixed Pair (Same Rank, Diff Color):</strong> 6:1</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">3. 21+3 Poker Hand</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>Suited Triple:</strong> 100:1</li>
                    <li><strong>Straight Flush:</strong> 40:1</li>
                    <li><strong>Three of a Kind:</strong> 30:1</li>
                    <li><strong>Straight:</strong> 10:1</li>
                    <li><strong>Flush:</strong> 5:1</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">4. 777 (Lucky Sevens)</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>Suited 7-7-7:</strong> 5,000:1</li>
                    <li><strong>Three 7s:</strong> 500:1</li>
                    <li><strong>Suited 7-7:</strong> 100:1</li>
                    <li><strong>Two 7s:</strong> 50:1</li>
                    <li><strong>One 7:</strong> 3:1</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">5. Buster Blackjack (Dealer Busts)</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>8+ Cards Bust &amp; Player BJ:</strong> 2,000:1</li>
                    <li><strong>8+ Cards Bust:</strong> 250:1</li>
                    <li><strong>7 Cards Bust:</strong> 50:1</li>
                    <li><strong>6 Cards Bust:</strong> 15:1</li>
                    <li><strong>5 Cards Bust:</strong> 4:1</li>
                    <li><strong>3-4 Cards Bust:</strong> 2:1</li>
                  </ul>
                </div>

                <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-700/60 space-y-1.5">
                  <div className="text-amber-300 font-bold text-sm">6. Lucky Lucky</div>
                  <ul className="text-emerald-200 text-[11px] space-y-1 list-disc pl-4 font-mono">
                    <li><strong>Suited 7-7-7:</strong> 200:1</li>
                    <li><strong>Unsuited 7-7-7:</strong> 50:1</li>
                    <li><strong>Suited 6-7-8:</strong> 100:1</li>
                    <li><strong>Unsuited 6-7-8:</strong> 30:1</li>
                    <li><strong>Suited 21:</strong> 15:1</li>
                    <li><strong>Unsuited 21:</strong> 3:1</li>
                    <li><strong>19 or 20 Total:</strong> 2:1</li>
                  </ul>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowSideBetRulesModal(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs cursor-pointer shadow"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* SESSION STATS MODAL */}
      {challengeNotice && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-xl bg-amber-500 text-black text-xs font-black shadow-2xl">
          {challengeNotice}
        </div>
      )}

      {showChallengesPanel && (
        <ChallengesPanel
          onClose={() => setShowChallengesPanel(false)}
          onPlay={startChallengePlay}
          challengeSessions={challengeSessionsById}
        />
      )}

      {showStatsModal && currentSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#0c2214] border-2 border-emerald-500/80 rounded-3xl w-full max-w-2xl p-6 shadow-2xl space-y-4 relative max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setShowStatsModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 text-amber-300 font-black text-lg border-b border-emerald-800 pb-2">
              <TrendingUp size={20} className="text-emerald-400" />
              <span>Session Stats: {currentSession.name}</span>
            </div>

            {(() => {
              const summary = summarizeGameStats(currentSession.gameStats);
              const mpPlayersList = isMultiplayer && Array.isArray(currentSession.players) ? currentSession.players : [];
              const selectedChartPlayer = statsChartPlayerId && statsChartPlayerId !== 'group'
                ? mpPlayersList.find((p) => p.id === statsChartPlayerId) || null
                : null;
              const chartHistory = selectedChartPlayer ? selectedChartPlayer.chipHistory : currentSession.chipHistory;
              const chartInitial = selectedChartPlayer
                ? (selectedChartPlayer.initialBankroll || currentSession.startingBankroll || 1000)
                : isMultiplayer && mpPlayersList.length > 0
                ? mpPlayersList.reduce((sum, p) => sum + (p.initialBankroll || currentSession.startingBankroll || 1000), 0)
                : (currentSession.initialBankroll || DEFAULT_STARTING_BANKROLL);
              const chartCurrent = selectedChartPlayer
                ? (selectedChartPlayer.bankroll || 0)
                : isMultiplayer
                ? mpPlayersList.reduce((sum, p) => sum + (p.bankroll || 0), 0)
                : (currentSession.bankroll || 0);
              const chartRounds = selectedChartPlayer
                ? (selectedChartPlayer.roundsPlayed || 0)
                : (summary.totalRounds || currentSession.roundsPlayed || 0);

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
                    <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-800/60">
                      <span className="text-[10px] text-slate-400 uppercase font-sans block">Total Rounds</span>
                      <span className="font-black text-amber-300 text-sm">{summary.totalRounds || currentSession.roundsPlayed || 0}</span>
                    </div>
                    <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-800/60">
                      <span className="text-[10px] text-slate-400 uppercase font-sans block">Main Bets P/L</span>
                      <span className={`font-black text-sm ${summary.totalMainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {summary.totalMainNet > 0 ? `+${money(summary.totalMainNet)}` : money(summary.totalMainNet)}
                      </span>
                    </div>
                    <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-800/60">
                      <span className="text-[10px] text-slate-400 uppercase font-sans block">Side Bets P/L</span>
                      <span className={`font-black text-sm ${summary.totalSideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {summary.totalSideNet > 0 ? `+${money(summary.totalSideNet)}` : money(summary.totalSideNet)}
                      </span>
                    </div>
                    <div className="bg-[#06180c] p-3 rounded-xl border border-emerald-800/60">
                      <span className="text-[10px] text-slate-400 uppercase font-sans block">Total P/L</span>
                      <span className={`font-black text-sm ${summary.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {summary.totalNet > 0 ? `+${money(summary.totalNet)}` : money(summary.totalNet)}
                      </span>
                    </div>
                  </div>

                  {/* CHIPS OVER TIME GRAPH */}
                  <div className="space-y-2">
                    {mpPlayersList.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => setStatsChartPlayerId('group')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border ${
                            !selectedChartPlayer
                              ? 'bg-amber-400 text-black border-amber-300'
                              : 'bg-[#06180c] text-emerald-300 border-emerald-800 hover:border-emerald-500'
                          }`}
                        >
                          Table Total
                        </button>
                        {mpPlayersList.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setStatsChartPlayerId(p.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border ${
                              selectedChartPlayer?.id === p.id
                                ? 'bg-amber-400 text-black border-amber-300'
                                : 'bg-[#06180c] text-emerald-300 border-emerald-800 hover:border-emerald-500'
                            }`}
                          >
                            {p.name}
                          </button>
                        ))}
                      </div>
                    )}
                    <ChipsHistoryChart
                      history={chartHistory}
                      initialBankroll={chartInitial}
                      currentBankroll={chartCurrent}
                      roundsPlayed={chartRounds}
                    />
                  </div>

                  <div className="bg-[#06180c] p-4 rounded-2xl border border-emerald-700/60 space-y-2">
                    <div className="grid grid-cols-5 text-[11px] font-black text-emerald-400 uppercase border-b border-emerald-800/80 pb-1.5">
                      <span>Game</span>
                      <span className="text-center">Rounds</span>
                      <span className="text-right">Main P/L</span>
                      <span className="text-right">Side P/L</span>
                      <span className="text-right">Total P/L</span>
                    </div>
                    <div className="space-y-1.5 text-xs font-mono">
                      {GAME_KEYS.filter((gk) => summary.byGame[gk].rounds > 0).length === 0 ? (
                        <div className="text-slate-400 font-sans text-center py-2">
                          Play at least 1 round to see per-game stats.
                        </div>
                      ) : (
                        GAME_KEYS.filter((gk) => summary.byGame[gk].rounds > 0).map((gk) => {
                          const gs = summary.byGame[gk];
                          return (
                            <div key={gk} className="grid grid-cols-5 items-center py-0.5">
                              <span className="text-white font-sans font-bold">{GAME_DISPLAY_NAMES[gk]}</span>
                              <span className="text-center text-amber-300 font-bold">{gs.rounds}</span>
                              <span className={`text-right ${gs.mainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {gs.mainNet > 0 ? `+${money(gs.mainNet)}` : money(gs.mainNet)}
                              </span>
                              <span className={`text-right ${gs.sideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {gs.sideNet > 0 ? `+${money(gs.sideNet)}` : money(gs.sideNet)}
                              </span>
                              <span className={`text-right font-black ${gs.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {gs.totalNet > 0 ? `+${money(gs.totalNet)}` : money(gs.totalNet)}
                              </span>
                            </div>
                          );
                        })
                      )}
                      <div className="grid grid-cols-5 items-center border-t border-emerald-800 pt-2 font-black text-sm">
                        <span className="text-amber-300 font-sans">TOTAL</span>
                        <span className="text-center text-amber-300">{summary.totalRounds}</span>
                        <span className={`text-right ${summary.totalMainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {summary.totalMainNet > 0 ? `+${money(summary.totalMainNet)}` : money(summary.totalMainNet)}
                        </span>
                        <span className={`text-right ${summary.totalSideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {summary.totalSideNet > 0 ? `+${money(summary.totalSideNet)}` : money(summary.totalSideNet)}
                        </span>
                        <span className={`text-right ${summary.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {summary.totalNet > 0 ? `+${money(summary.totalNet)}` : money(summary.totalNet)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isMultiplayer && Array.isArray(currentSession.players) && currentSession.players.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-black text-amber-300 uppercase tracking-wider">Player Breakdown</div>
                      <div className="space-y-2">
                        {currentSession.players.map((p) => {
                          const pSum = summarizeGameStats(p.gameStats);
                          return (
                            <div key={p.id} className="bg-[#071a0e] p-3 rounded-xl border border-emerald-800/60 space-y-1.5">
                              <div className="flex items-center justify-between text-xs font-bold">
                                <span className="text-white">{p.name}</span>
                                <span className="font-mono text-amber-300">Bankroll: {p.bankroll?.toLocaleString()}</span>
                              </div>
                              <div className="grid grid-cols-5 text-[10px] font-bold text-slate-400 border-b border-emerald-900/60 pb-1">
                                <span>Game</span>
                                <span className="text-center">Rnds</span>
                                <span className="text-right">Main P/L</span>
                                <span className="text-right">Side P/L</span>
                                <span className="text-right">Total P/L</span>
                              </div>
                              <div className="space-y-0.5 text-[10px] font-mono">
                                {GAME_KEYS.filter((gk) => pSum.byGame[gk].rounds > 0).map((gk) => {
                                  const gs = pSum.byGame[gk];
                                  return (
                                    <div key={gk} className="grid grid-cols-5 items-center">
                                      <span className="text-slate-300 font-sans">{GAME_DISPLAY_NAMES[gk]}</span>
                                      <span className="text-center text-amber-300">{gs.rounds}</span>
                                      <span className={`text-right ${gs.mainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                        {gs.mainNet > 0 ? `+${money(gs.mainNet)}` : money(gs.mainNet)}
                                      </span>
                                      <span className={`text-right ${gs.sideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                        {gs.sideNet > 0 ? `+${money(gs.sideNet)}` : money(gs.sideNet)}
                                      </span>
                                      <span className={`text-right font-bold ${gs.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                        {gs.totalNet > 0 ? `+${money(gs.totalNet)}` : money(gs.totalNet)}
                                      </span>
                                    </div>
                                  );
                                })}
                                <div className="grid grid-cols-5 items-center border-t border-emerald-900/50 pt-1 font-black">
                                  <span className="text-amber-300 font-sans">TOTAL</span>
                                  <span className="text-center text-amber-300">{pSum.totalRounds}</span>
                                  <span className={`text-right ${pSum.totalMainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {pSum.totalMainNet > 0 ? `+${money(pSum.totalMainNet)}` : money(pSum.totalMainNet)}
                                  </span>
                                  <span className={`text-right ${pSum.totalSideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {pSum.totalSideNet > 0 ? `+${money(pSum.totalSideNet)}` : money(pSum.totalSideNet)}
                                  </span>
                                  <span className={`text-right ${pSum.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                    {pSum.totalNet > 0 ? `+${money(pSum.totalNet)}` : money(pSum.totalNet)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            <button
              type="button"
              onClick={() => setShowStatsModal(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs cursor-pointer shadow"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* MULTIPLAYER ROUND SUMMARY & LEADERBOARD MODAL */}
      {isMultiplayer && mpStage === 'results' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-fade-in">
          <div className="bg-[#0e2216] border-2 border-amber-400 rounded-3xl w-full max-w-xl p-6 shadow-2xl space-y-4 relative max-h-[90vh] overflow-y-auto text-center">
            <div className="w-14 h-14 rounded-full bg-amber-400/20 border-2 border-amber-400 flex items-center justify-center text-amber-300 mx-auto shadow-lg">
              <Trophy size={32} />
            </div>

            <div>
              <h2 className="text-2xl font-black text-amber-300">Round Summary & Leaderboard</h2>
              <p className="text-xs text-emerald-300/80 mt-1">
                Session: <strong className="text-white">{currentSession?.name}</strong> · Game: <strong className="text-amber-300 uppercase">{activeGame}</strong>
              </p>
            </div>

            <div className="bg-[#07180d] p-4 rounded-2xl border border-emerald-700/60 space-y-3 text-left">
              <div className="grid grid-cols-5 text-[11px] font-black text-amber-300 uppercase pb-2 border-b border-emerald-800 text-center">
                <span className="text-left">Player</span>
                <span>Main Bet</span>
                <span>Side Bets</span>
                <span>Total Net</span>
                <span className="text-right">Bankroll</span>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {(currentSession?.players || []).map((p) => {
                  const res = mpRoundResults.find((r) => r.playerId === p.id);
                  const isDealer = p.name === currentSession?.assignedDealer;
                  const mainNet = res ? (res.mainNet || 0) : 0;
                  const sideNet = res ? (res.sideNet || 0) : 0;
                  const profit = res ? res.netProfit : (isDealer && isDealerHouseOn ? mpRoundResults.reduce((sum, r) => sum - r.netProfit, 0) : 0);

                  return (
                    <div
                      key={p.id}
                      className={`p-3 rounded-xl border grid grid-cols-5 items-center text-xs font-bold ${
                        isDealer
                          ? 'bg-amber-950/40 border-amber-500/60'
                          : 'bg-[#0a2012] border-emerald-800/60'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-left">
                        <span className="text-white text-sm truncate">{p.name}</span>
                        {isDealer && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400 text-black font-black uppercase flex items-center gap-1 shrink-0">
                            <Crown size={10} /> Dealer
                          </span>
                        )}
                      </div>

                      <div className={`text-center font-mono ${mainNet > 0 ? 'text-emerald-400' : mainNet < 0 ? 'text-rose-400' : 'text-slate-300'}`}>
                        {mainNet > 0 ? `+${money(mainNet)}` : mainNet < 0 ? `-${money(Math.abs(mainNet))}` : '0'}
                      </div>

                      <div className={`text-center font-mono ${sideNet > 0 ? 'text-emerald-400' : sideNet < 0 ? 'text-rose-400' : 'text-slate-300'}`}>
                        {sideNet > 0 ? `+${money(sideNet)}` : sideNet < 0 ? `-${money(Math.abs(sideNet))}` : '0'}
                      </div>

                      <div className={`text-center font-mono font-black ${profit > 0 ? 'text-emerald-400' : profit < 0 ? 'text-rose-400' : 'text-slate-300'}`}>
                        {profit > 0 ? `+${money(profit)}` : profit < 0 ? `-${money(Math.abs(profit))}` : '0'}
                      </div>

                      <div className="text-right font-mono text-amber-300 font-extrabold text-sm">
                        {money(p.bankroll)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                clearUthTimeouts();
                clearTcpTimeouts();
                uthDeckRef.current = [];
                uthDealerCardsRef.current = [];
                uthCommunityCardsRef.current = [];
                uthMpPlayersRef.current = {};
                tcpDeckRef.current = [];
                tcpDealerCardsRef.current = [];
                tcpMpPlayersRef.current = {};
                setUthDeck([]);
                setMpStage('wager');
                setMpCurrentBetIndex(0);
                setMpCurrentActionIndex(0);
                setDealerCards([]);
                setSlots([
                  { slotIndex: 0, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
                  { slotIndex: 1, active: false, originalBet: 0, insuranceBet: 0, sideWagers: { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 }, hands: [] },
                ]);
                setMpPlayerHands({});
                setMpWagersPerPlayer({});
                setWagers([0, 0]);
                setWagerInputTexts(['0', '0']);
                setSideWagers([
                  { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
                  { pairs: 0, twentyOne: 0, sevens: 0, buster: 0, luckyLucky: 0 },
                ]);
                setBjSideInputTexts([
                  { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
                  { pairs: '0', twentyOne: '0', sevens: '0', buster: '0', luckyLucky: '0' },
                ]);
                setRouletteBets([]);
                setRouletteInputTexts({});
                setCrapsInputTexts({});
                setWinningNumber(null);
                setRouletteError('');
                setBaccaratMainBets({ player: 0, banker: 0, tie: 0 });
                setBaccaratSideBets(createEmptyBaccaratSideBets());
                setBaccaratInputTexts(createEmptyBaccaratInputTexts());
                setBaccaratHandState(null);
                setBaccaratSideResults({});
                setUthStage('betting');
                setUthResultBanner(null);
                setUthPlayerCards([]);
                setUthDealerCards([]);
                setUthCommunityCards([]);
                setUthPlayerHandEval(null);
                setUthDealerHandEval(null);
                setUthDealerQualifies(false);
                const firstBettor = activeBettors[0];
                const restoredUth = firstBettor
                  ? getRestorableUthBets(uthLastBetsByPlayer[firstBettor.id], firstBettor.bankroll)
                  : { bets: { ante: 0, blind: 0, trips: 0, play: 0 }, texts: { ante: '0', blind: '0', trips: '0' } };
                setUthBets(restoredUth.bets);
                setUthInputTexts(restoredUth.texts);
                setUthMpPlayers({});
                setUthMpQueue([]);
                setUthMpQueueIdx(0);
                setUthCardsRevealed(true);
                setUthError('');
                setUthDealing(false);
                const restoredTcp = firstBettor
                  ? getRestorableTcpBets(tcpLastBetsByPlayer[firstBettor.id], firstBettor.bankroll)
                  : { bets: { ante: 0, pairPlus: 0, sixCard: 0, play: 0 }, texts: { ante: '0', pairPlus: '0', sixCard: '0' } };
                setTcpBets(restoredTcp.bets);
                setTcpInputTexts(restoredTcp.texts);
                setTcpStage('betting');
                setTcpResultBanner(null);
                setTcpPlayerCards([]);
                setTcpDealerCards([]);
                setTcpMpPlayers({});
                setTcpCardsRevealed(true);
                setTcpError('');
                setTcpDealing(false);
                clearVpTimeouts();
                vpDeckRef.current = [];
                vpDealtKeysRef.current = new Set();
                vpMpResultsRef.current = [];
                setVpStage('betting');
                setVpHand([]);
                setVpHeld([false, false, false, false, false]);
                setVpResultBanner(null);
                setVpError('');
                setVpDealing(false);
                clearPgTimeouts();
                pgDeckRef.current = [];
                pgDealerCardsRef.current = [];
                pgMpPlayersRef.current = {};
                setPgMpPlayers({});
                setPgStage('betting');
                setPgPlayerCards([]);
                setPgCardLocations(['hi', 'hi', 'hi', 'hi', 'hi', 'hi', 'hi']);
                setPgDealerCards([]);
                setPgDealerHigh([]);
                setPgDealerLow([]);
                setPgDealerSplitShown(false);
                setPgDealerAutoPush(false);
                setPgDealing(false);
                setPgCardsRevealed(true);
                setPgResultBanner(null);
                setPgError('');
                const firstPgRestored = firstBettor
                  ? getRestorablePgBets(pgLastBetsByPlayer[firstBettor.id], firstBettor.bankroll)
                  : { bets: { main: 0, aceHigh: 0, fortune: 0 }, texts: { main: '0', aceHigh: '0', fortune: '0' } };
                setPgBets(firstPgRestored.bets);
                setPgInputTexts(firstPgRestored.texts);
                clearMsTimeouts();
                msDeckRef.current = [];
                msCommunityCardsRef.current = [];
                msMpPlayersRef.current = {};
                setMsMpPlayers({});
                setMsMpQueue([]);
                setMsMpQueueIdx(0);
                setMsStage('betting');
                setMsPlayerCards([]);
                setMsCommunityCards([]);
                setMsDealing(false);
                setMsCardsRevealed(true);
                setMsResultBanner(null);
                setMsError('');
                const firstMsRestored = firstBettor
                  ? getRestorableMsBets(msLastBetsByPlayer[firstBettor.id], firstBettor.bankroll)
                  : { bets: { ante: 0, bonus3: 0, street3: 0, street4: 0, street5: 0 }, texts: { ante: '0', bonus3: '0' } };
                setMsBets(firstMsRestored.bets);
                setMsInputTexts(firstMsRestored.texts);
                clearLirTimeouts();
                lirDeckRef.current = [];
                lirCommunityCardsRef.current = [];
                lirMpPlayersRef.current = {};
                setLirMpPlayers({});
                setLirMpQueue([]);
                setLirMpQueueIdx(0);
                setLirStage('betting');
                setLirPlayerCards([]);
                setLirCommunityCards([]);
                setLirSpot1Active(true);
                setLirSpot2Active(true);
                setLirDealing(false);
                setLirCardsRevealed(true);
                setLirResultBanner(null);
                setLirError('');
                const firstLirRestored = firstBettor
                  ? getRestorableLirBets(lirLastBetsByPlayer[firstBettor.id], firstBettor.bankroll)
                  : { bets: { base: 0, bonus3: 0 }, texts: { base: '0', bonus3: '0' } };
                setLirBets(firstLirRestored.bets);
                setLirInputTexts(firstLirRestored.texts);
                setGamePhase('betting');
                setResultBanner(null);
                setRouletteResultBanner(null);
                setBaccaratResultBanner(null);
                clearKenoTimers();
                setKenoDrawing(false);
                setKenoDrawnNumbers([]);
                setKenoRevealedCount(0);
                setKenoResultBanner(null);
                setMpPendingKenoResults(null);
                setKenoError('');
                setKenoSelectedSpots([]);
              }}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm shadow-xl cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-2"
            >
              Start Next Round →
            </button>
          </div>
        </div>
      )}

      {!hasSession ? (
        <div className="flex-1 flex items-center justify-center py-10">
          <div className="bg-[#0c2214] border-2 border-emerald-600/80 rounded-3xl p-6 sm:p-8 text-center space-y-3 max-w-sm shadow-2xl">
            <Layers size={26} className="mx-auto text-amber-400" />
            <div className="text-lg font-black text-amber-300">No Casino Session</div>
            <p className="text-xs text-emerald-300/80 leading-relaxed">
              Nothing has been created yet. Set up a session with your own bankroll and house rules to start playing.
            </p>
            <button
              type="button"
              onClick={() => setShowSessionModal(true)}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-slate-950 font-black text-xs shadow cursor-pointer transition-transform active:scale-95"
            >
              Create Session
            </button>
            <button
              type="button"
              onClick={openChallengesPanel}
              className="px-4 py-2 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-amber-600/60 text-amber-300 font-black text-xs shadow cursor-pointer transition-transform active:scale-95 inline-flex items-center gap-1.5"
            >
              <Trophy size={13} /> Challenges
            </button>
            <Link to="/" className="block text-[11px] font-bold text-emerald-300 hover:text-white">← Exit to Home</Link>
          </div>
        </div>
      ) : (
      <>
      {/* HEADER BAR */}
      <div className="max-w-6xl mx-auto w-full flex items-center justify-between gap-3 flex-wrap bg-[#0c2214] p-3.5 sm:p-4 rounded-2xl border border-emerald-800/60 shadow-2xl z-10">
        <div className="flex items-center gap-3 flex-wrap">
          <Link
            to="/"
            className="p-2 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-300 transition-colors shadow flex items-center gap-1.5 text-xs font-bold"
            title="Return to Poker Tracker home"
          >
            <Home size={16} /> Home
          </Link>
          <button
            type="button"
            onClick={() => {
              setShowTableGamesMenu(false);
              setShowOtherGamesMenu(false);
              setShowGameSelector(true);
            }}
            className="p-2 rounded-xl bg-amber-950/80 hover:bg-amber-900 border border-amber-600/60 text-amber-300 transition-colors shadow flex items-center gap-1 text-xs font-bold cursor-pointer"
          >
            Switch Game
          </button>

          <div>
            <h1 className="text-base sm:text-xl font-black text-amber-300 flex items-center gap-2 flex-wrap">
              <Coins size={20} className="text-amber-400 shrink-0" />
              {activeGame === 'blackjack' || isFreeBet || isSpanish21 ? (
                <>
                  <span>
                    {isSpanish21
                      ? 'Spanish 21'
                      : isFreeBet
                      ? 'Free Bet Blackjack'
                      : 'Blackjack'}
                  </span>
                  <span className="text-[11px] sm:text-xs font-mono font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded-lg border border-emerald-700/60">
                    Shoe: {bjShoeCount} cards (Cut: {bjCutCardRef.current || 'None'})
                  </span>
                </>
              ) : activeGame === 'roulette' ? (
                <span>Roulette</span>
              ) : activeGame === 'craps' ? (
                <span>Craps</span>
              ) : activeGame === 'baccarat' ? (
                <>
                  <span>Baccarat</span>
                  <span className="text-[11px] sm:text-xs font-mono font-bold text-red-400 bg-rose-950 px-2 py-0.5 rounded-lg border border-red-700/60">
                    Shoe: {baccaratShoeCount} cards (Cut: {baccaratCutCardRef.current})
                  </span>
                </>
              ) : activeGame === 'ultimateth' ? (
                <span>Ultimate Texas Hold 'Em</span>
              ) : activeGame === 'caribbeanstud' ? (
                <span>Caribbean Stud Poker</span>
              ) : activeGame === 'crazy4poker' ? (
                <span>Crazy 4 Poker</span>
              ) : activeGame === 'blackjackswitch' ? (
                <span>Blackjack Switch</span>
              ) : activeGame === 'doubledownmadness' ? (
                <span>Double Down Madness</span>
              ) : activeGame === 'videopoker' ? (
                <span>Video Poker</span>
              ) : activeGame === 'paigow' ? (
                <span>Face Up Pai Gow Poker</span>
              ) : activeGame === 'mississippistud' ? (
                <span>Mississippi Stud</span>
              ) : activeGame === 'letitride' ? (
                <span>Let It Ride</span>
              ) : activeGame === 'sicbo' ? (
                <span>Sic Bo</span>
              ) : activeGame === 'keno' ? (
                <span>Keno</span>
              ) : activeGame === 'djwild' ? (
                <span>DJ Wild Poker</span>
              ) : activeGame === 'casinowar' ? (
                <span>Casino War</span>
              ) : activeGame === 'highcardflush' ? (
                <span>High Card Flush</span>
              ) : (
                <span>3 Card Poker</span>
              )}
            </h1>
            <p className="text-[11px] text-emerald-400/80 font-semibold">
              {isSpanish21
                ? (isAdvantage
                    ? '6-Deck + 10♠ · S17 · 3:2 BJ · Player 21 Always Wins · Double Any Cards · Rescue · Count · Charlie'
                    : isRigged
                    ? '6-Deck · H17 · 21s Push · Dealer BJ Beats BJ · Double First 2 Only · No Rescue · Super Bonus Only'
                    : isUnfair
                    ? '8-Deck · H17 · 3:2 BJ · Double Any Cards · Rescue · No Re-Doubling · 21 Bonuses'
                    : '6-Deck · H17 · 3:2 BJ · Player 21 Always Wins · Double Any Cards · Double Down Rescue · Late Surrender · 21 Bonuses')
                : isFreeBet
                ? (isAdvantage
                    ? '4-Deck · Dealer 22 Busts · Free Doubles 9/10/11 · Free Splits · H17 · 3:2 BJ · Pot of Gold · TriLux'
                    : isRigged
                    ? 'H17 · 6:5 BJ · Dealer 22 & 23 Push · No Free Split Aces/9s · Pot of Gold · TriLux'
                    : isUnfair
                    ? 'H17 · 6:5 BJ · 8 Decks · Dealer 22 Pushes · No Free Double on 9 · No Resplit Aces'
                    : '6-Deck · H17 · 3:2 BJ · Free Doubles 9/10/11 · Free Splits 2s–9s & Aces · Dealer 22 Pushes · Pot of Gold · TriLux')
                : activeGame === 'blackjackswitch'
                ? (isRigged
                    ? '6-Deck · H17 · 1:1 BJ · Dealer 22 & 23 Push · No Splits · No DAS · Double 9/10/11 · Super Match · Push 22'
                    : isUnfair
                    ? '8-Deck · H17 · 1:1 BJ · Double 9/10/11 · Natural BJ Pushes Dealer BJ · Super Match · Push 22'
                    : isAdvantage
                    ? '6-Deck · S17 · 3:2 BJ · Early Surrender · Hit/Resplit Aces · Switched BJ Counts · Super Match · Push 22'
                    : '6-Deck · H17 · 1:1 BJ · Switch Once · DAS · Split to 4 · Dealer 22 Pushes · Super Match · Push 22')
                : activeGame === 'doubledownmadness'
                ? (isRigged
                    ? '6-Deck · H17 · 6:5 Unsuited BJ · Dealer 22 & 23 Push · One Double · Push 22 9:1'
                    : isUnfair
                    ? '8-Deck · H17 · 3:2 BJ · Dealer 22 Pushes · Two Doubles · No Double on Hard 9'
                    : isAdvantage
                    ? '4-Deck · S17 · Suited BJ 2:1 · Live Count · 5-Card Charlie · One Card Start · Push 22 22 or 23'
                    : '6-Deck · H17 · 1 Card Start · Hit & Double Repeatedly · Dealer 22 Pushes · Suited BJ 2:1 · Two Random Side Bets')
                : activeGame === 'blackjack'
                ? (isAdvantage ? '4-Deck · No Cut Card · Live Hi-Lo Count · 5-Card Charlie · S17 · 3:2 BJ · DAS · Multi-Side Bets' : isRigged
                    ? 'H17 · 6:5 BJ · No Resplit Aces · No DAS · Double 10/11 · Push on 22 · Multi-Side Bets'
                    : isUnfair
                    ? 'H17 · 6:5 BJ · No Resplit Aces · DAS · Multi-Side Bets'
                    : 'S17 · 3:2 BJ · DAS · Late Surrender · Multi-Side Bets')
                : activeGame === 'roulette'
                ? (isAdvantage ? 'No Zero · 36 Numbers · 2% Win Bonus · Straight, Split, Corner, Street' : isRigged
                    ? 'Triple Zero 0/00/000 · Straight 32:1 · Basket 6:1 · Green 11:1 · Split, Corner, Street'
                    : isUnfair
                    ? 'Double Zero 0/00 · Basket Bet 6:1 · Straight, Split, Corner, Street'
                    : 'Single Zero 0 · First 4 8:1 · Straight, Split, Corner, Street')
                : activeGame === 'craps'
                ? (isAdvantage ? 'Standard Craps · 2 Pushes Pass · 11 Pushes Don\'t Pass · Field 12 (3:1)' : isRigged
                    ? 'Standard Points (4–10) · 2,3,7,12 Lose Come-Out · No Odds · Field 12 (2:1)'
                    : isCraplessCraps
                    ? 'Crapless Craps (2,3,11,12 Points) · No Don\'t Pass / Don\'t Come / Lay Odds · Place 2–12 · Field 12 (2:1)'
                    : 'Standard Craps · Pass Line · Free Odds · Place Bets · Field 12 (3:1)')
                : activeGame === 'baccarat'
                ? (isAdvantage ? 'Player Nat 9 & Banker Nat 8 3:2 · Banker 1:1 · 5 Treasures · Dragon Bonus · Pairs' : isRigged
                    ? 'Banker 0.95:1 (6=1:2 · 7=Push) · Tie 7:1 · 5 Treasures · Dragon Bonus · Pairs'
                    : isUnfair
                    ? 'Banker 0.95:1 · Tie 8:1 · 5 Treasures · Dragon Bonus · Pairs'
                    : 'Banker 0.95:1 · Tie 9:1 · 5 Treasures · Dragon Bonus · Pairs')
                : activeGame === 'ultimateth'
                ? (isAdvantage ? 'Equal Ante & Blind · Flop Check / 2x / 3x · Turn Check / 2x · Trips Flush 7:1, Straight 4:1' : isRigged
                    ? '4s+ Qualifies · Blind: Straight Push, Flush 1:1, Royal 100:1 · Trips: Straight 4:1, Flush 5:1, Trips 2:1'
                    : isUnfair
                    ? 'Equal Ante & Blind · Preflop 3x/4x, Flop 2x, River 1x · Trips Flush 6:1, Straight 5:1'
                    : 'Equal Ante & Blind · Preflop 3x/4x, Flop 2x, River 1x · Trips Flush 7:1, Straight 4:1')
                : activeGame === 'caribbeanstud'
                ? (isAdvantage ? 'Ante + Raise 2x · Ace-High Qualifies · Two Dealer Cards Exposed' : isRigged
                    ? 'Ante + Raise 2x · Dealer Needs a Pair · Ante Loses Under Two Pair · Royal 50:1'
                    : isUnfair
                    ? 'Ante + Raise 2x · A-K Qualifies · Reduced Raise Paytable (Royal 70:1)'
                    : 'Ante + Raise 2x · A-K Qualifies · Royal 100:1')
                : activeGame === 'crazy4poker'
                ? (isRigged
                    ? 'Ante + Super Bonus + Queens Up + DiamondZ (For 1) · Ace-High Qualifies · Play 2x Max'
                    : isUnfair
                    ? 'Ante + Super Bonus + Queens Up + DiamondZ · K-High Qualifies · 3x Only with Two Pair+'
                    : isAdvantage
                    ? 'Ante + Super Bonus + Queens Up + DiamondZ (3♦ A/K Push) · K-High Qualifies · Play 1x–3x'
                    : 'Ante + Super Bonus + Queens Up + DiamondZ · K-High Qualifies · Play 1x–3x (Aces+ to Raise)')
                : activeGame === 'videopoker'
                ? (isAdvantage ? '9/6 Jacks or Better · 53-Card Deck with Joker · Payouts For 1 · 5-Coin Royal 4,000' : isRigged
                    ? '6/5 Queens or Better · 52-Card Draw · Payouts For 1 · 5-Coin Royal 2,000'
                    : isUnfair
                    ? '8/5 Jacks or Better · 52-Card Draw · Payouts For 1 · 5-Coin Royal 4,000'
                    : '9/6 Jacks or Better · 52-Card Draw · Payouts For 1 · 5-Coin Royal 4,000')
                : activeGame === 'paigow'
                ? (isAdvantage ? '53 Cards · Semi-Wild Joker · Player Wins Copies · No Commission 1:1' : isRigged
                    ? '53 Cards · Semi-Wild Joker · Dealer A/K/Q-High Push · 2,500:1 7-Card SF · 30:1 Both A-High'
                    : isUnfair
                    ? '53 Cards · Semi-Wild Joker · Dealer A/K-High Push · 4,000:1 7-Card SF · 30:1 Both Ace-High'
                    : '53 Cards · Semi-Wild Joker · Dealer Ace-High Push · No Commission 1:1 · Ace-High & Fortune Bonus')
                : activeGame === 'mississippistud'
                ? (isAdvantage ? '3 Streets (1x–3x) · Pair of 10s Wins · Royal 500:1 · 3 Card Bonus (50:1)' : isRigged
                    ? '3 Streets (1x–3x) · Royal 200:1 · Q+ 1:1 · 9–J Push (7s/8s Lose) · Two Pair 3:2 · 3 Card Bonus'
                    : isUnfair
                    ? '3 Streets (1x–3x) · Royal 300:1 · J+ 1:1 · 7–10 Push (6s Lose) · 3 Card Bonus'
                    : '3 Streets (1x–3x) · Royal 500:1 · J+ 1:1 · 6–10 Push · 3 Card Bonus (50:1)')
                : activeGame === 'letitride'
                ? (isAdvantage ? '3 Equal Bets · 8s or Better 1:1 · Royal 1,000:1 · SF 200:1 · Pull Back #1 & #2' : isRigged
                    ? '3 Equal Bets · J+ 1:1 · Royal 300:1 · SF 100:1 · Pull Back #1 & #2 · 3 Card Bonus (30:1)'
                    : isUnfair
                    ? '3 Equal Bets · 10+ 1:1 · Royal 500:1 · SF 200:1 · Pull Back #1 & #2 · 3 Card Bonus (40:1)'
                    : '3 Equal Bets · 10+ 1:1 · Royal 1,000:1 · SF 200:1 · Pull Back #1 & #2 · 3 Card Bonus (50:1)')
                : activeGame === 'sicbo'
                ? (isAdvantage ? 'Big/Small/Odd/Even Win on Triples · Specific Triple 180:1 · Any Triple 30:1 · Total 4/17 60:1' : isRigged
                    ? 'Main Bets Lose on Double/Triple · Combos 4:1 · 3-Match Single 2:1 · Specific Triple 150:1 · Total 4/17 50:1'
                    : isUnfair
                    ? 'Big/Small/Odd/Even Lose on Triple · Specific Triple 150:1 · Any Triple 24:1 · Total 4/17 50:1'
                    : 'Big/Small/Odd/Even Lose on Triple · Specific Triple 180:1 · Any Triple 30:1 · Total 4/17 60:1')
                : activeGame === 'keno'
                ? (isAdvantage ? 'Pick 1–10 Spots · Numbers 1–74 · 20 Drawn · Payouts FOR 1 · Max 10,000' : isRigged
                    ? 'Pick 1–10 Spots · 18 Drawn · Payouts FOR 1 · Quick Pick 5/10 & Autoplay · Max 5,000'
                    : isUnfair
                    ? 'Pick 1–10 Spots · 20 Drawn · Payouts FOR 1 · Quick Pick 5/10 & Autoplay · Max 5,000'
                    : 'Pick 1–10 Spots · 20 Drawn · Payouts FOR 1 · Quick Pick 5/10 & Autoplay · Max 10,000')
                : activeGame === 'djwild'
                ? (isAdvantage ? '54 Cards · 2 Jokers · One Dealer Card Exposed · Ante/Blind/2x Play · Trips · Bad Beat'
                    : isRigged
                    ? '52 Cards · No Joker · Dealer Wins Ties · Blind Pushes Full House or Lower · Trips · Bad Beat'
                    : isUnfair
                    ? '53 Cards · Wild Deuces + Joker · Reduced Blind Pays · Trips · Bad Beat'
                    : '53 Cards · Four Wild Deuces + Joker · Ante/Blind/2x Play · Trips · Two-Way Bad Beat')
                : activeGame === 'casinowar'
                ? (isAdvantage ? 'One Card Each · Highest Rank Wins · Tie 10:1 · Leftover Tie Pays Raise + Bonus'
                    : isRigged
                    ? 'One Card Each · Highest Rank Wins · Surrender Costs 75% · War Pays 1:2 on the Raise'
                    : isUnfair
                    ? 'One Card Each · Highest Rank Wins · No Surrender · Second Tie Loses · Tie 9:1'
                    : 'One Card Each · Highest Rank Wins · Tie 10:1 · Surrender Half · War Pays 1:1, Main Pushes')
                : activeGame === 'highcardflush'
                ? (isAdvantage ? 'Longest Flush Wins · 7-High Qualifies · Raise 2x/3x/4x · Flush & Straight Flush Bonuses'
                    : isRigged
                    ? 'Longest Flush Wins · King-High Qualifies · All Raises 1x · Flush & Straight Flush Bonuses'
                    : isUnfair
                    ? 'Longest Flush Wins · Jack-High Qualifies · 5-Card 2x · 6/7-Card 2x · Bonuses'
                    : 'Longest Flush Wins · Dealer Qualifies on 3-Card 9-High · 5-Card 2x · 6/7-Card 3x · Bonuses')
                : (isAdvantage ? 'Ante & Play 1:1 (Q-High Qualifies) · One Dealer Card Exposed · Pair Plus · 6-Card Bonus' : isRigged
                    ? 'Ante & Play 1:1 (K-High Qualifies) · Ante Bonus · Pair Plus (30:1) · 6-Card Bonus (500:1)'
                    : 'Ante & Play 1:1 (Q-High Qualifies) · Ante Bonus · Pair Plus · 6-Card Bonus')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          {/* Active Session Button */}
          <button
            type="button"
            onClick={() => setShowSessionModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#081a0e] hover:bg-emerald-950 border border-emerald-600/60 text-xs font-bold text-emerald-300 cursor-pointer shadow"
            title="Manage casino sessions"
          >
            <Layers size={14} className="text-amber-400" />
            <span className="truncate max-w-[100px]">{currentSession?.name || 'Session'}</span>
          </button>

          {/* Table Tier Selector */}
          <div className="flex items-center gap-2 bg-[#06180c] px-2.5 sm:px-3 py-1.5 rounded-xl border border-emerald-700/60 max-w-full">
            <span className="text-xs text-emerald-300 font-bold shrink-0">Stakes:</span>
            <select
              value={activeGame === 'blackjack' || activeGame === 'freebet' || activeGame === 'spanish21' || activeGame === 'doubledownmadness' ? bjTierId : activeGame === 'roulette' ? rouletteTierId : activeGame === 'craps' ? crapsTierId : activeGame === 'baccarat' ? baccaratTierId : activeGame === 'ultimateth' ? uthTierId : activeGame === 'videopoker' ? vpTierId : activeGame === 'paigow' ? pgTierId : activeGame === 'mississippistud' ? msTierId : activeGame === 'letitride' ? lirTierId : activeGame === 'sicbo' ? sicboTierId : activeGame === 'keno' ? kenoTierId : activeGame === 'blackjackswitch' ? bjTierId : tcpTierId}
              onChange={(e) => {
                if (activeGame === 'blackjack' || activeGame === 'freebet' || activeGame === 'spanish21' || activeGame === 'blackjackswitch' || activeGame === 'doubledownmadness') setBjTierId(e.target.value);
                else if (activeGame === 'roulette') setRouletteTierId(e.target.value);
                else if (activeGame === 'craps') setCrapsTierId(e.target.value);
                else if (activeGame === 'baccarat') setBaccaratTierId(e.target.value);
                else if (activeGame === 'ultimateth') setUthTierId(e.target.value);
                else if (activeGame === 'videopoker') setVpTierId(e.target.value);
                else if (activeGame === 'paigow') setPgTierId(e.target.value);
                else if (activeGame === 'mississippistud') setMsTierId(e.target.value);
                else if (activeGame === 'letitride') setLirTierId(e.target.value);
                else if (activeGame === 'sicbo') setSicboTierId(e.target.value);
                else if (activeGame === 'keno') setKenoTierId(e.target.value);
                else setTcpTierId(e.target.value);
              }}
              disabled={
                ((activeGame === 'blackjack' || activeGame === 'freebet' || activeGame === 'spanish21') && gamePhase !== 'betting') ||
                (activeGame === 'blackjackswitch' && bjSwitchPhase !== 'betting') ||
                (activeGame === 'doubledownmadness' && ddmPhase !== 'betting') ||
                (activeGame === 'roulette' && rouletteSpinning) ||
                (activeGame === 'baccarat' && baccaratDealing) ||
                (activeGame === 'craps' && crapsRolling) ||
                (activeGame === 'ultimateth' && (uthDealing || uthStage !== 'betting' || (isMultiplayer && Object.keys(uthMpPlayers).length > 0))) ||
                (activeGame === 'threecard' && (tcpDealing || tcpStage !== 'betting' || (isMultiplayer && Object.keys(tcpMpPlayers).length > 0))) ||
                (activeGame === 'caribbeanstud' && (cspDealing || cspStage !== 'betting')) ||
                (activeGame === 'crazy4poker' && (c4Dealing || c4Stage !== 'betting')) ||
                (activeGame === 'highcardflush' && (hcfDealing || hcfStage !== 'betting')) ||
                (activeGame === 'casinowar' && (warDealing || warStage !== 'betting')) ||
                (activeGame === 'videopoker' && (vpDealing || vpStage === 'hold')) ||
                (activeGame === 'paigow' && (pgDealing || pgStage !== 'betting' || (isMultiplayer && Object.keys(pgMpPlayers).length > 0))) ||
                (activeGame === 'mississippistud' && (msDealing || msStage !== 'betting' || (isMultiplayer && Object.keys(msMpPlayers).length > 0))) ||
                (activeGame === 'letitride' && (lirDealing || lirStage !== 'betting' || (isMultiplayer && Object.keys(lirMpPlayers).length > 0))) ||
                (activeGame === 'sicbo' && sicboRolling) ||
                (activeGame === 'djwild' && (djDealing || djStage !== 'betting')) ||
                (activeGame === 'keno' && (kenoDrawing || kenoAutoplayMode !== 'none'))
              }
              className="bg-[#0c2214] border border-emerald-600/60 rounded-lg px-2 py-1 text-xs font-bold text-amber-300 focus:outline-none cursor-pointer disabled:opacity-50 max-w-[175px] sm:max-w-none truncate"
            >
              {(activeGame === 'blackjack' || activeGame === 'freebet' || activeGame === 'spanish21' || activeGame === 'blackjackswitch' || activeGame === 'doubledownmadness' ? BJ_TABLE_TIERS : activeGame === 'roulette' ? ROULETTE_TABLE_TIERS : activeGame === 'craps' ? CRAPS_TABLE_TIERS : activeGame === 'baccarat' ? BACCARAT_TABLE_TIERS : activeGame === 'ultimateth' ? UTH_TABLE_TIERS : activeGame === 'videopoker' ? VP_TABLE_TIERS : activeGame === 'paigow' ? PG_TABLE_TIERS : activeGame === 'mississippistud' ? MS_TABLE_TIERS : activeGame === 'letitride' ? LIR_TABLE_TIERS : activeGame === 'sicbo' ? SICBO_TABLE_TIERS : activeGame === 'keno' ? KENO_TABLE_TIERS : TCP_TABLE_TIERS).map((tier) => {
                const isUnlocked = bankroll >= tier.unlock;
                return (
                  <option key={tier.id} value={tier.id} disabled={!isUnlocked}>
                    {activeGame === 'videopoker'
                      ? `${tier.name} (Coin: ${formatBetAmount(tier.coinValue, tier.id)})`
                      : `${tier.name} (${formatStakeRange(tier.minBet, tier.maxBet, tier.id)})`}
                    {!isUnlocked ? ' 🔒' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Challenges */}
          <button
            type="button"
            onClick={() => setShowChallengesPanel(true)}
            className="px-2.5 py-1.5 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-amber-600/60 text-amber-300 font-bold text-xs flex items-center gap-1 cursor-pointer"
          >
            <Trophy size={14} /> Challenges
          </button>

          {/* Session Stats */}
          <button
            type="button"
            onClick={() => setShowStatsModal(true)}
            className="px-2.5 py-1.5 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-300 font-bold text-xs flex items-center gap-1 cursor-pointer"
          >
            <TrendingUp size={14} /> Stats
          </button>

          {/* Table Rules & Limits */}
          <button
            type="button"
            onClick={() => setShowBettingLimitsModal(true)}
            className="px-2.5 py-1.5 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-emerald-700/60 text-amber-300 font-bold text-xs flex items-center gap-1 cursor-pointer"
          >
            <Info size={14} /> Rules & Limits
          </button>

          {/* Paytables (All Games) */}
          <button
            type="button"
            onClick={() => setShowSideBetRulesModal(true)}
            className="px-2.5 py-1.5 rounded-xl bg-amber-950/70 hover:bg-amber-900 border border-amber-600/60 text-amber-300 font-bold text-xs flex items-center gap-1 cursor-pointer"
          >
            <HelpCircle size={14} /> Paytables
          </button>

          {/* Autoplay toggle (A) */}
          {['roulette', 'craps', 'sicbo', 'baccarat', 'threecard', 'paigow', 'casinowar'].includes(activeGame) && !isMultiplayer && (
            <button
              type="button"
              onClick={() => handleToggleAutoplay(activeGame)}
              className={`px-2.5 py-1.5 rounded-xl border font-bold text-xs flex items-center gap-1 cursor-pointer ${
                autoplayGame === activeGame
                  ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-300 text-slate-900'
                  : 'bg-emerald-950 hover:bg-emerald-900 border-emerald-700/60 text-emerald-300'
              }`}
            >
              <Play size={14} /> {autoplayGame === activeGame ? 'Autoplay ON (A)' : 'Autoplay (A)'}
            </button>
          )}

          {/* Bankroll Counter */}
          <div className="flex items-center gap-2 bg-gradient-to-r from-amber-500/20 to-amber-600/10 border border-amber-500/50 px-3.5 py-1.5 rounded-xl shadow">
            <Coins size={16} className="text-amber-400" />
            <div className="text-left">
              <div className="text-[9px] text-amber-300/80 uppercase font-black">
                {isMultiplayer ? (currentMpBettor?.name || 'Bankroll') : 'Bankroll'}
              </div>
              <div className="text-base font-black font-mono text-amber-300 leading-none">
                {formatBankroll(bankroll)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MULTIPLAYER / PASS & PLAY TURN BANNER */}
      {isMultiplayer && (
        <div className="max-w-6xl mx-auto w-full mt-3 bg-gradient-to-r from-[#170a24] via-[#0d1c12] to-[#170a24] p-3.5 rounded-2xl border-2 border-amber-400/80 shadow-2xl flex items-center justify-between gap-3 flex-wrap z-10 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shadow">
              <Users size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-black text-amber-300 uppercase tracking-widest flex items-center gap-1">
                  👥 Play with Friends: {currentSession.name}
                </span>

                {/* SWITCH DEALER DROPDOWN */}
                <div className="flex items-center gap-1 bg-amber-950/90 px-2 py-0.5 rounded-lg border border-amber-500/50 text-[11px]">
                  <Crown size={12} className="text-amber-400" />
                  <span className="text-amber-300 font-bold">Dealer:</span>
                  <select
                    value={currentSession.assignedDealer || 'House'}
                    onChange={(e) => handleSwitchSessionDealer(e.target.value)}
                    className="bg-[#0c2214] text-amber-300 font-bold text-[11px] rounded px-1 py-0.5 border border-amber-400/40 focus:outline-none cursor-pointer"
                  >
                    <option value="House">House</option>
                    {(currentSession.players || []).map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* DEALER IS HOUSE TOGGLE BUTTON */}
                <button
                  type="button"
                  onClick={handleToggleDealerIsHouse}
                  className={`text-[10px] px-2 py-0.5 rounded-md font-extrabold border transition-colors cursor-pointer ${
                    isDealerHouseOn
                      ? 'bg-amber-500 text-black border-amber-300 shadow'
                      : 'bg-slate-900 text-slate-300 border-slate-700'
                  }`}
                  title="Toggle whether dealer wins/pays non-dealer players"
                >
                  Dealer is House: {isDealerHouseOn ? 'ON (Dealer Pays/Wins)' : 'OFF (System Pays/Wins)'}
                </button>
              </div>

              <div className="text-sm font-black text-white flex items-center gap-2 mt-1">
                {currentMpBettor ? (
                  <>
                    <span>Current Turn:</span>
                    <span className="text-amber-300 font-mono underline decoration-amber-400">{currentMpBettor.name}</span>
                    <span className="text-xs font-mono text-emerald-400 font-bold bg-black/40 px-2 py-0.5 rounded border border-emerald-500/40">
                      Bankroll: {money(currentMpBettor.bankroll)}
                    </span>
                  </>
                ) : (
                  <span>All Active Players</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-amber-300 bg-amber-950/80 px-3 py-1.5 rounded-xl border border-amber-600/60 shadow">
              {activeGame === 'ultimateth'
                ? (uthStage === 'showdown'
                    ? 'Showdown'
                    : uthStage === 'flop'
                    ? `Flop Action (${uthMpQueueIdx + 1}/${Math.max(1, uthMpQueue.length)})`
                    : uthStage === 'turn'
                    ? `Turn Action (${uthMpQueueIdx + 1}/${Math.max(1, uthMpQueue.length)})`
                    : uthStage === 'river'
                    ? `River Action (${uthMpQueueIdx + 1}/${Math.max(1, uthMpQueue.length)})`
                    : `Bet & Preflop (${mpCurrentBetIndex + 1}/${activeBettors.length})`)
                : activeGame === 'threecard'
                ? (tcpStage === 'showdown'
                    ? 'Showdown'
                    : `Player Turn (${mpCurrentBetIndex + 1}/${activeBettors.length})`)
                : activeGame === 'videopoker'
                ? `Player Turn (${mpCurrentBetIndex + 1}/${activeBettors.length}) · ${vpStage === 'hold' ? 'Hold & Draw' : vpStage === 'settled' ? 'Result' : 'Bet'}`
                : activeGame === 'paigow'
                ? (pgStage === 'showdown'
                    ? 'Showdown'
                    : `Player Turn (${mpCurrentBetIndex + 1}/${activeBettors.length}) · ${pgStage === 'setting' ? 'Set Hi & Lo' : 'Bet'}`)
                : activeGame === 'mississippistud'
                ? (msStage === 'showdown'
                    ? 'Showdown'
                    : msStage === 'street4'
                    ? `4th Street (${msMpQueueIdx + 1}/${Math.max(1, msMpQueue.length)})`
                    : msStage === 'street5'
                    ? `5th Street (${msMpQueueIdx + 1}/${Math.max(1, msMpQueue.length)})`
                    : `Bet & 3rd Street (${mpCurrentBetIndex + 1}/${activeBettors.length})`)
                : activeGame === 'letitride'
                ? (lirStage === 'showdown'
                    ? 'Showdown'
                    : lirStage === 'decision2'
                    ? `4th Card (${lirMpQueueIdx + 1}/${Math.max(1, lirMpQueue.length)})`
                    : `Bet & 3 Cards (${mpCurrentBetIndex + 1}/${activeBettors.length})`)
                : (mpStage === 'wager' ? `Betting (${mpCurrentBetIndex + 1}/${activeBettors.length})` : mpStage === 'action' ? `Hand Action (${mpCurrentActionIndex + 1}/${activeBettors.length})` : mpStage === 'reveal' ? 'Show Bets' : 'Round Results')}
            </span>
          </div>
        </div>
      )}

      {challengeMode && (
        <div className="max-w-6xl mx-auto w-full mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/60 bg-amber-950/40 px-3 py-2 z-10">
          <div className="text-[11px] font-bold text-amber-200 flex items-center gap-2 flex-wrap">
            <Trophy size={14} className="text-amber-300" />
            <span>{challengeSession.name}</span>
            <span className="font-mono text-amber-300">
              Bankroll: {(challengeSession.bankroll ?? 0).toLocaleString()} units
            </span>
            <span className="text-amber-200/70">Bets 1-{CHALLENGE_MAX_BET} units</span>
          </div>
          <button
            type="button"
            onClick={() => setShowChallengesPanel(true)}
            className="px-2.5 py-1 rounded-lg bg-amber-400 text-black font-black text-[10px] uppercase tracking-wide hover:bg-amber-300 cursor-pointer"
          >
            All Challenges
          </button>
        </div>
      )}

      {/* ============================================================== */}
      {/* GAME VIEW 1: CASINO BLACKJACK FELT                            */}
      {/* ============================================================== */}
      {(activeGame === 'blackjack' || activeGame === 'freebet' || isSpanish21) ? (() => {
        const BjView = activeGame === 'freebet' ? FreeBetBlackjackGame : isSpanish21 ? Spanish21Game : BlackjackGame;
        return <BjView ctx={{ activeBettors, activeHand, activeHandIdx, activeHandInfo, activeSideBetTypes, activeSlot, activeSlotIdx, bankroll, bjSelectedChip, bjSideInputTexts, currentBjTier, currentMpBettor, dealError, dealerCards, gamePhase, handleBjMainBlur, handleBjSideBlur, handleClearAllWagers, handleClearSlot, handleClickBjMainSpot, handleClickBjSideSpot, handleDeal, handleDouble, handleDoubleWagers, handleEvenMoneyDecision, handleHit, handleInsuranceDecision, handleRebet, handleResetForNextRound, handleSideWagerChange, handleSplit, handleStand, handleSurrender, handleDoubleRescue, handleRescueContinue, rescuePrompt, handleWagerInputChange, isActionPending, isAdvantage, isFreeBet, isSpanish21, isMultiplayer, isRigged, isUnfair, lastWagers, money, mpCurrentActionIndex, mpCurrentBetIndex, mpStage, resultBanner, setActiveHandIdx, setBjSelectedChip, sideWagers, slots, totalBjWagerPlaced, visibleBjSlots, wagerInputTexts, wagers, bjTrueCount, bjDecksRemaining, bjRunningCount }} />
      })() : activeGame === 'blackjackswitch' ? (
        <BlackjackSwitchGame ctx={{ bankroll, currentBjTier, isAdvantage, isUnfair, isRigged, money, onPhaseChange: setBjSwitchPhase, recordRound: recordBjSwitchRound, trackChallenge: (payload) => recordChallenge(recordSwitchRound, payload) }} />
      ) : activeGame === 'doubledownmadness' ? (
        <DoubleDownMadnessGame ctx={{ bankroll, currentBjTier, isAdvantage, isUnfair, isRigged, money, onPhaseChange: setDdmPhase, recordRound: recordDdmRound, trackChallenge: (payload) => recordChallenge(recordDdmRound, payload) }} />
      ) : activeGame === 'roulette' ? (
        <RouletteGame ctx={{ activeBettors, currentRouletteTier, getRouletteBetKey, getRouletteMaxBet, handleClearRouletteBets, handleDirectRouletteBetBlur, handleDirectRouletteBetChange, handlePlaceRouletteBet, handleRebetRoulette, handleSpinRoulette, isAdvantage, isMultiplayer, isRigged, isUnfair, lastRouletteBets, money, mpCurrentBetIndex, mpPendingRouletteResults, mpStage, mpWagersPerPlayer, rouletteBets, rouletteError, rouletteHistory, rouletteInputTexts, rouletteResultBanner, rouletteSelectedChip, rouletteSpinning, rouletteWheel, rouletteVariant, setRouletteWheel: changeRouletteWheel, challengeMode, challengeWonNumbers, setMpPendingRouletteResults, setRouletteSelectedChip, updateMpRoundSettlement, wheelAngle, winningNumber }} />
      ) : activeGame === 'baccarat' ? (
        <BaccaratGame ctx={{ activeBettors, baccaratDealing, baccaratDealingStageText, baccaratError, baccaratHandState, baccaratInputTexts, baccaratLastMainBets, baccaratLastSideBets, baccaratMainBets, baccaratResultBanner, baccaratRoadmap, baccaratSelectedChip, baccaratSideBets, baccaratSideResults, currentBaccaratTier, handleBaccaratMainInputBlur, handleBaccaratMainInputChange, handleBaccaratSideInputBlur, handleBaccaratSideInputChange, handleClearAllBaccaratBets, handleClearBaccaratSideSpot, handleClearSingleBaccaratBet, handleClickBaccaratMainSpot, handleClickBaccaratSideSpot, handleDealBaccarat, handleRebetBaccarat, isAdvantage, isMultiplayer, isRigged, isUnfair, money, mpCurrentBetIndex, mpStage, mpWagersPerPlayer, setBaccaratSelectedChip, totalBaccaratWagers }} />
      ) : activeGame === 'craps' ? (
        <CrapsGame ctx={{ activeBettors, crapsBonusBetLive, crapsBets, crapsDontPassHits, crapsHistory, crapsHitsTracker, crapsInputTexts, crapsLastBets, crapsLastDice, crapsPassHits, crapsPoint, crapsResultBanner, crapsRolling, crapsSelectedChip, crapsShooterStreak, currentCrapsTier, currentMpBettor, currentSession, handleAddCrapsBet, handleClearAllCrapsBets, handleClearSingleRollBets, handleCrapsInputBlur, handleCrapsInputChange, handleRebetCraps, handleRollCraps, handleSaveCurrentCrapsPlayerBets, isAdvantage, isMultiplayer, isRigged, isUnfair, money, mpCrapsBettingMode, mpStage, mpWagersPerPlayer, setCrapsBets, setCrapsError, setCrapsSelectedChip, setMpCrapsBettingMode, setMpCrapsEditingPlayerId, setMpCurrentBetIndex, setMpStage, syncCrapsInputTextsFromBets }} />
      ) : activeGame === 'ultimateth' ? (
        <UltimateTexasHoldemGame ctx={{ bankroll, currentMpBettor, currentUthTier, handleAddUthChip, handleClearAllUthBets, handleDealUth, handleNextUthHand, handleRebetUth, handleShowUthCards, handleUthFlopCheck, handleUthFlopPlay, handleUthTurnCheck, handleUthTurnPlay, handleUthInputBlur, handleUthInputChange, handleUthPreflopCheck, handleUthPreflopPlay, handleUthRiverFold, handleUthRiverPlay, isAdvantage, isRigged, isUnfair, isMultiplayer, money, setMpStage, setUthSelectedChip, uthBets, uthCardsRevealed, uthCommunityCards, uthDealerCards, uthDealerHandEval, uthDealerQualifies, uthDealing, uthError, uthInputTexts, uthLastBets, uthLastBetsByPlayer, uthPlayerCards, uthResultBanner, uthSelectedChip, uthStage }} />
      ) : activeGame === 'threecard' ? (
        <ThreeCardPokerGame ctx={{ activeBettors, bankroll, currentMpBettor, currentTcpTier, handleAddTcpChip, handleClearAllTcpBets, handleClearTcpBet, handleDealTcp, handleNextTcpHand, handleRebetTcp, handleShowTcpCards, handleTcpFold, handleTcpInputBlur, handleTcpInputChange, handleTcpPassNext, handleTcpPlay, isAdvantage, isMultiplayer, isRigged, isUnfair, money, mpCurrentBetIndex, setMpStage, setTcpSelectedChip, tcpBets, tcpCardsRevealed, tcpDealerCards, tcpDealing, tcpError, tcpInputTexts, tcpLastBets, tcpLastBetsByPlayer, tcpPlayerCards, tcpResultBanner, tcpSelectedChip, tcpStage }} />
      ) : activeGame === 'caribbeanstud' ? (
        <CaribbeanStudGame ctx={{ bankroll, cspBets, cspDealerCards, cspDealing, cspError, cspInputTexts, cspLastBets, cspPlayerCards, cspResultBanner, cspSelectedChip, cspStage, currentCspTier, handleAddCspChip, handleClearAllCspBets, handleClearCspBet, handleCspFold, handleCspInputBlur, handleCspInputChange, handleCspRaise, handleDealCsp, handleNextCspHand, handleRebetCsp, isAdvantage, isMultiplayer, isRigged, isUnfair, money, setCspSelectedChip }} />
      ) : activeGame === 'crazy4poker' ? (
        <Crazy4PokerGame ctx={{ bankroll, c4Bets, c4DealerCards, c4Dealing, c4Error, c4InputTexts, c4LastBets, c4PlayerCards, c4ResultBanner, c4SelectedChip, c4Stage, currentC4Tier, handleAddC4Chip, handleClearAllC4Bets, handleClearC4Bet, handleC4Fold, handleC4InputBlur, handleC4InputChange, handleC4Play, handleC4PlayInputBlur, handleC4PlayInputChange, handleDealC4, handleNextC4Hand, handleRebetC4, isAdvantage, isMultiplayer, isRigged, isUnfair, money, setC4SelectedChip }} />
      ) : activeGame === 'casinowar' ? (
        <CasinoWarGame ctx={{ autoplayOn: autoplayGame === 'casinowar', bankroll, currentWarTier, handleClearAllWarBets, handleClearWarBet, handleDealWar, handleNextWarHand, handleRebetWar, handleWarGoToWar, handleWarInputBlur, handleWarInputChange, handleWarSurrender, isAdvantage, isMultiplayer, isRigged, isUnfair, money, setWarSelectedChip, warBets, warCounters, warDealerCard, warDealing, warError, warInputTexts, warLastBets, warPlayerCard, warResultBanner, warSelectedChip, warStage, warWarDealerCard, warWarPlayerCard }} />
      ) : activeGame === 'djwild' ? (
        <DjWildPokerGame ctx={{ bankroll, currentDjTier, djBets, djDealerCards, djDealing, djError, djInputTexts, djLastBets, djPlayerCards, djResultBanner, djSelectedChip, djStage, handleAddDjChip, handleClearAllDjBets, handleClearDjBet, handleDealDj, handleDjFold, handleDjInputBlur, handleDjInputChange, handleDjPlay, handleNextDjHand, handleRebetDj, isAdvantage, isMultiplayer, isRigged, isUnfair, money, setDjSelectedChip }} />
      ) : activeGame === 'highcardflush' ? (
        <HighCardFlushGame ctx={{ bankroll, currentHcfTier, handleClearAllHcfBets, handleClearHcfBet, handleDealHcf, handleHcfFold, handleHcfInputBlur, handleHcfInputChange, handleHcfRaise, handleHcfRaiseInputBlur, handleHcfRaiseInputChange, handleNextHcfHand, handleRebetHcf, hcfBets, hcfDealerCards, hcfDealing, hcfError, hcfInputTexts, hcfLastBets, hcfPlayerCards, hcfResultBanner, hcfSelectedChip, hcfStage, isAdvantage, isMultiplayer, isRigged, isUnfair, money, setHcfSelectedChip }} />
      ) : activeGame === 'videopoker' ? (
        <VideoPokerGame ctx={{ activeBettors, bankroll, currentVpTier, handleAdvanceVpMp, handleClearVpHolds, handleDealVp, handleDrawVp, handleSelectVpCoins, handleToggleVpHold, isAdvantage, isMultiplayer, isRigged, isUnfair, money, mpCurrentBetIndex, vpCoins, vpDealing, vpError, vpHand, vpHeld, vpResultBanner, vpStage }} />
      ) : activeGame === 'paigow' ? (
        <PaiGowGame ctx={{ currentMpBettor, currentPgTier, handleAddPgChip, handleApplyPgHouseWay, handleClearAllPgBets, handleClearPgBet, handleDealPaiGow, handleNextPgHand, handlePgInputBlur, handlePgInputChange, handleRebetPg, handleShowPgCards, handleSubmitPgHand, handleTogglePgCard, isAdvantage, isMultiplayer, isRigged, isUnfair, money, pgBets, pgCardLocations, pgCardsRevealed, pgDealerAutoPush, pgDealerCards, pgDealerHigh, pgDealerLow, pgDealerSplitShown, pgDealing, pgError, pgInputTexts, pgLastBets, pgLastBetsByPlayer, pgPlayerCards, pgResultBanner, pgSelectedChip, pgStage, setMpStage, setPgSelectedChip }} />
      ) : activeGame === 'mississippistud' ? (
        <MississippiStudGame ctx={{ bankroll, currentMpBettor, currentMsTier, handleAddMsChip, handleClearAllMsBets, handleClearMsBet, handleDealMs, handleMsFold, handleMsInputBlur, handleMsInputChange, handleMsStreetBet, handleNextMsHand, handleRebetMs, handleShowMsCards, isAdvantage, isMultiplayer, isRigged, isUnfair, money, msBets, msCardsRevealed, msCommunityCards, msDealing, msError, msInputTexts, msLastBets, msLastBetsByPlayer, msPlayerCards, msResultBanner, msSelectedChip, msStage, setMpStage, setMsSelectedChip }} />
      ) : activeGame === 'sicbo' ? (
        <SicBoGame ctx={{ activeBettors, currentSicboTier, getSicboBetKey, handleClearSicboBets, handleDirectSicboBetBlur, handleDirectSicboBetChange, handlePlaceSicboBet, handleRebetSicbo, handleRollSicbo, isAdvantage, isMultiplayer, isRigged, isUnfair, money, mpCurrentBetIndex, mpPendingSicboResults, mpStage, mpWagersPerPlayer, setMpPendingSicboResults, setSicboSelectedChip, sicboBets, sicboDice, sicboError, sicboHistory, sicboInputTexts, sicboLastBets, sicboResultBanner, sicboRolling, sicboSelectedChip, sicboSettledDice, updateMpRoundSettlement }} />
      ) : activeGame === 'keno' ? (
        <KenoGame ctx={{ activeBettors, currentKenoTier, getValidatedKenoN, handleAddKenoChip, handleClearKenoSpots, handleKenoRandomCountBlur, handleKenoRandomCountChange, handleKenoWagerInputBlur, handleKenoWagerInputChange, handleQuickPickKeno, handleRebetKeno, handleSkipKenoAutoplay, handleStartFixedKenoAutoplay, handleStartKenoDraw, handleToggleContinuousKenoAutoplay, handleToggleKenoSpot, isMultiplayer, isRigged, isUnfair, kenoAutoplayMode, kenoAutoplayNRef, kenoAutoplayRemaining, kenoAutoplayStatsRef, kenoAutoplaySummary, kenoAutoplayTotal, kenoDrawHistory, kenoDrawing, kenoDrawnNumbers, kenoOutcomeTally, kenoError, kenoLastTicket, kenoLockedWagerRef, kenoMaxNumber, kenoRandomCountInput, kenoResultBanner, kenoRevealedCount, kenoSelectedSpots, kenoWager, kenoWagerInput, money, mpCurrentBetIndex, mpPendingKenoResults, mpStage, setKenoAutoplaySummary, setMpPendingKenoResults, updateMpRoundSettlement }} />
      ) : activeGame === 'letitride' ? (
        <LetItRideGame ctx={{ currentLirTier, currentMpBettor, handleAddLirChip, handleClearAllLirBets, handleClearLirBet, handleDealLir, handleLirInputBlur, handleLirInputChange, handleLirLetItRide, handleLirPullBack, handleNextLirHand, handleRebetLir, handleShowLirCards, isAdvantage, isMultiplayer, isRigged, isUnfair, lirBets, lirCardsRevealed, lirCommunityCards, lirDealing, lirError, lirInputTexts, lirLastBets, lirLastBetsByPlayer, lirPlayerCards, lirResultBanner, lirSelectedChip, lirSpot1Active, lirSpot2Active, lirStage, money, setLirSelectedChip, setMpStage }} />
      ) : null}
      </>
      )}
    </div>
  );
}
