import React from 'react';
import { useAppSettings, suitTextClass } from '@/lib/appSettings';
const SUIT_SYMBOL = { s: '♠', h: '♥', d: '♦', c: '♣' };

function getBjCutCard(unfair, advantage = false, rng = Math.random) {
  if (advantage) return 0;
  return unfair
    ? Math.floor(rng() * (104 - 78 + 1)) + 78
    : Math.floor(rng() * (78 - 52 + 1)) + 52;
}

function getHiLoCountValue(card) {
  if (!card || card.hidden) return 0;
  if (['A', '10', 'J', 'Q', 'K'].includes(card.rank)) return -1;
  if (['2', '3', '4', '5', '6'].includes(card.rank)) return 1;
  return 0;
}

function create4DeckShoe(rng = Math.random) {
  const suits = ['s', 'h', 'd', 'c'];
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const deck = [];
  for (let d = 0; d < 4; d++) {
    for (const s of suits) {
      for (const r of ranks) {
        deck.push({ rank: r, suit: s, id: `4d-${d}-${s}-${r}-${Math.random()}` });
      }
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}



function getHiLoCardValue(card) {
  if (!card || !card.rank) return 0;
  const r = String(card.rank);
  if (['2', '3', '4', '5', '6'].includes(r)) return 1;
  if (['7', '8', '9'].includes(r)) return 0;
  if (['10', 'J', 'Q', 'K', 'A'].includes(r)) return -1;
  return 0;
}

function create6DeckShoe(rng = Math.random) {
  const suits = ['s', 'h', 'd', 'c'];
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const deck = [];
  for (let d = 0; d < 6; d++) {
    for (const s of suits) {
      for (const r of ranks) {
        deck.push({ rank: r, suit: s, id: `${d}-${s}-${r}-${Math.random()}` });
      }
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Spanish 21: 48-card decks (all four 10s removed). Advantage mode adds the
// 10 of spades back to every deck.
function createSpanish21Shoe(decks = 6, addTenSpades = false, rng = Math.random) {
  const suits = ['s', 'h', 'd', 'c'];
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', 'J', 'Q', 'K', 'A'];
  const deck = [];
  for (let d = 0; d < decks; d++) {
    for (const s of suits) {
      for (const r of ranks) {
        deck.push({ rank: r, suit: s, id: `sj-${d}-${s}-${r}-${Math.random()}` });
      }
    }
    if (addTenSpades) deck.push({ rank: '10', suit: 's', id: `sj-${d}-s-10-${Math.random()}` });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Power Blackjack strips every 9 and 10 from the shoe. Unfair removes 8s too,
// and Rigged removes 7s, 8s, 9s and 10s.
function createPowerBlackjackShoe(houseRulesMode = 'fair', rng = Math.random) {
  const suits = ['s', 'h', 'd', 'c'];
  const removed = houseRulesMode === 'rigged'
    ? ['7', '8', '9', '10']
    : houseRulesMode === 'unfair'
    ? ['8', '9', '10']
    : ['9', '10'];
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']
    .filter((rank) => !removed.includes(rank));
  const deck = [];
  for (let d = 0; d < 8; d++) {
    for (const s of suits) {
      for (const r of ranks) {
        deck.push({ rank: r, suit: s, id: `pb-${d}-${s}-${r}-${Math.random()}` });
      }
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function create8DeckShoe(rng = Math.random) {
  const suits = ['s', 'h', 'd', 'c'];
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const deck = [];
  for (let d = 0; d < 8; d++) {
    for (const s of suits) {
      for (const r of ranks) {
        deck.push({ rank: r, suit: s, id: `b8-${d}-${s}-${r}-${Math.random()}` });
      }
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function create1DeckShoe(includeJoker = false, rng = Math.random) {
  const suits = ['s', 'h', 'd', 'c'];
  const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const deck = [];
  for (const s of suits) {
    for (const r of ranks) {
      deck.push({ rank: r, suit: s, id: `1d-${s}-${r}-${Math.random()}` });
    }
  }
  if (includeJoker) {
    deck.push({ rank: 'JOKER', suit: 'j', isJoker: true, id: `1d-joker-${Math.random()}` });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function cardValue(rank) {
  if (['J', 'Q', 'K', '10'].includes(rank)) return 10;
  if (rank === 'A') return 11;
  return Number(rank) || 0;
}

function calculateHandTotal(cards, isSplit = false) {
  if (!cards || cards.length === 0) return { total: 0, isSoft: false, isBlackjack: false, isBust: false };
  let sum = 0;
  let aces = 0;
  for (const c of cards) {
    if (!c || c.hidden) continue;
    if (c.rank === 'A') {
      aces++;
      sum += 11;
    } else {
      sum += cardValue(c.rank);
    }
  }
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces--;
  }
  const isSoft = aces > 0 && sum <= 21;
  const isBlackjack = !isSplit && cards.length === 2 && sum === 21 && cards.every((c) => !c.hidden);
  const isBust = sum > 21;
  return { total: sum, isSoft, isBlackjack, isBust };
}

function canSplitCards(c1, c2) {
  if (!c1 || !c2) return false;
  return cardValue(c1.rank) === cardValue(c2.rank);
}

// BACCARAT CARD VALUE & TOTALS

function CardView({ card, size = 'normal', highlight = false, sideways = false }) {
  const { deckColors, colorblindDeck } = useAppSettings();
  // Baccarat turns drawn third cards sideways: rank on the left, suit on the right.
  const dims = sideways
    ? (size === 'small' ? 'w-14 sm:w-16 h-10 sm:h-11' : 'w-[62px] sm:w-[82px] h-12 sm:h-16')
    : (size === 'small' ? 'w-10 sm:w-11 h-14 sm:h-16' : 'w-12 sm:w-16 h-[70px] sm:h-22');
  const layout = sideways ? 'flex-row items-center justify-center gap-1' : 'flex-col items-center justify-center';
  if (!card) return null;
  if (card.hidden) {
    return (
      <div className={`rounded-xl border-2 border-amber-400/60 bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 shadow-md flex items-center justify-center text-amber-300 font-extrabold select-none ${dims} ${
        size === 'small' ? 'text-sm' : 'text-base'
      }`}>
        <div className="w-full h-full m-1 border border-amber-400/30 rounded-lg flex items-center justify-center bg-blue-950/40 text-lg">
          ♠
        </div>
      </div>
    );
  }
  if (card.isJoker || card.rank === 'JOKER') {
    return (
      <div className={`rounded-xl bg-gradient-to-br from-amber-50 via-yellow-50 to-purple-100 shadow-md flex ${layout} items-center justify-center p-1 font-black select-none ${
        highlight
          ? 'border-2 border-amber-400 ring-2 ring-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.9)]'
          : 'border-2 border-purple-500'
      } ${dims} text-purple-800`}>
        <span className={sideways ? 'inline-flex items-center shrink-0 text-[9px] font-black tracking-tight leading-none' : (size === 'small' ? 'text-[8px] sm:text-[9px] font-black tracking-tighter leading-none' : 'text-[10px] sm:text-xs font-black tracking-tight leading-none')}>
          JOKER
        </span>
        <span className={sideways ? 'inline-flex items-center shrink-0 text-base leading-tight text-amber-500' : (size === 'small' ? 'text-base sm:text-lg leading-tight text-amber-500' : 'text-xl sm:text-2xl leading-tight text-amber-500')}>
          ★
        </span>
      </div>
    );
  }
  const textColor = suitTextClass(card.suit, deckColors, colorblindDeck);

  const rankClass = sideways
    ? `inline-flex items-center justify-center shrink-0 ${size === 'small' ? 'text-xs sm:text-sm font-black leading-none' : 'text-sm sm:text-lg font-black leading-none'}`
    : `block w-full text-center ${size === 'small' ? 'text-xs sm:text-sm font-extrabold leading-none' : 'text-sm sm:text-lg font-black leading-none'}`;

  const suitClass = sideways
    ? `inline-flex items-center justify-center shrink-0 ${size === 'small' ? 'text-sm sm:text-base leading-none' : 'text-lg sm:text-2xl leading-none'}`
    : `block w-full text-center ${size === 'small' ? 'text-sm sm:text-base leading-none' : 'text-lg sm:text-2xl leading-none'}`;

  return (
    <div className={`rounded-xl bg-white shadow-md flex ${layout} items-center justify-center p-1 font-black select-none ${
      highlight
        ? 'border-2 border-amber-400 ring-2 ring-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.9)]'
        : 'border border-slate-300'
    } ${dims} ${textColor}`}>
      <span className={rankClass}>
        {card.rank}
      </span>
      <span className={suitClass}>
        {SUIT_SYMBOL[card.suit]}
      </span>
    </div>
  );
}


// Reserves a card's footprint while a hand is still being dealt, so cards land
// in fixed positions instead of re-centering after every new card.
function CardSlot({ size = 'normal', sideways = false }) {
  const dims = sideways
    ? (size === 'small' ? 'w-14 sm:w-16 h-10 sm:h-11' : 'w-[62px] sm:w-[82px] h-12 sm:h-16')
    : (size === 'small' ? 'w-10 sm:w-11 h-14 sm:h-16' : 'w-12 sm:w-16 h-[70px] sm:h-22');
  return <div className={`${dims} rounded-xl border-2 border-dashed border-white/15 bg-black/10`} aria-hidden="true" />;
}

export { SUIT_SYMBOL, getBjCutCard, getHiLoCountValue, create4DeckShoe, createSpanish21Shoe, getHiLoCardValue, create6DeckShoe, create8DeckShoe, createPowerBlackjackShoe, create1DeckShoe, cardValue, calculateHandTotal, canSplitCards, CardView, CardSlot };
