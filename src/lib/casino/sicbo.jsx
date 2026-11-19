import React from 'react';
const SICBO_PIP_POSITIONS = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

function SicBoDie({ value, size = 'md' }) {
  const pips = SICBO_PIP_POSITIONS[value] || SICBO_PIP_POSITIONS[1];
  const dimClass =
    size === 'xs'
      ? 'w-5 h-5 rounded-md'
      : size === 'sm'
      ? 'w-7 h-7 rounded-lg'
      : size === 'lg'
      ? 'w-16 h-16 sm:w-20 sm:h-20 rounded-2xl'
      : 'w-11 h-11 sm:w-12 sm:h-12 rounded-xl';
  const pipRadius = size === 'xs' ? 10 : size === 'sm' ? 9 : 8.5;
  const pipColor = value === 1 || value === 4 ? '#dc2626' : '#0f172a';
  return (
    <div className={`${dimClass} bg-gradient-to-br from-white via-stone-50 to-stone-200 border border-stone-300 shadow-md shrink-0 flex items-center justify-center`}>
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {pips.map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r={pipRadius} fill={pipColor} />
        ))}
      </svg>
    </div>
  );
}

const SICBO_TWO_DICE_COMBOS = [
  [1, 2], [1, 3], [1, 4], [1, 5], [1, 6],
  [2, 3], [2, 4], [2, 5], [2, 6],
  [3, 4], [3, 5], [3, 6],
  [4, 5], [4, 6],
  [5, 6],
];

const SICBO_TOTAL_ODDS = {
  4: { fair: 60, unfair: 50 },
  5: { fair: 30, unfair: 18 },
  6: { fair: 18, unfair: 14 },
  7: { fair: 12, unfair: 12 },
  8: { fair: 8, unfair: 8 },
  9: { fair: 6, unfair: 6 },
  10: { fair: 6, unfair: 6 },
  11: { fair: 6, unfair: 6 },
  12: { fair: 6, unfair: 6 },
  13: { fair: 8, unfair: 8 },
  14: { fair: 12, unfair: 12 },
  15: { fair: 18, unfair: 14 },
  16: { fair: 30, unfair: 18 },
  17: { fair: 60, unfair: 50 },
};

function evaluateSicBoBetOutcome(bet, dice, isUnfairMode, isRiggedMode = false, isAdvantageMode = false) {
  const [d1, d2, d3] = dice;
  const sum = d1 + d2 + d3;
  const isTriple = d1 === d2 && d2 === d3;
  const isDouble = d1 === d2 || d2 === d3 || d1 === d3;
  const losesMain = isRiggedMode ? isDouble : isAdvantageMode ? false : isTriple;
  let win = false;
  let mult = 0;

  if (bet.type === 'small') {
    win = (isAdvantageMode && isTriple) || (!losesMain && sum >= 4 && sum <= 10);
    mult = 1;
  } else if (bet.type === 'big') {
    win = (isAdvantageMode && isTriple) || (!losesMain && sum >= 11 && sum <= 17);
    mult = 1;
  } else if (bet.type === 'odd') {
    win = (isAdvantageMode && isTriple) || (!losesMain && sum % 2 === 1);
    mult = 1;
  } else if (bet.type === 'even') {
    win = (isAdvantageMode && isTriple) || (!losesMain && sum % 2 === 0);
    mult = 1;
  } else if (bet.type === 'single') {
    const n = bet.nums[0];
    const count = dice.filter((d) => d === n).length;
    if (count > 0) {
      win = true;
      mult = count === 3 ? (isRiggedMode ? 2 : 3) : count; // 1:1 (1 die), 2:1 (2 dice), 3:1 (3 dice) [2:1 in rigged]
    }
  } else if (bet.type === 'combo') {
    const [a, b] = bet.nums;
    win = dice.includes(a) && dice.includes(b);
    mult = isRiggedMode ? 4 : isUnfairMode ? 5 : 6;
  } else if (bet.type === 'double') {
    const n = bet.nums[0];
    win = dice.filter((d) => d === n).length >= 2;
    mult = isUnfairMode ? 8 : 11;
  } else if (bet.type === 'anytriple') {
    win = isTriple;
    mult = isUnfairMode ? 24 : 30;
  } else if (bet.type === 'triple') {
    const n = bet.nums[0];
    win = isTriple && d1 === n;
    mult = isUnfairMode ? 150 : 180;
  } else if (bet.type === 'total') {
    const t = bet.nums[0];
    win = sum === t;
    const spec = SICBO_TOTAL_ODDS[t];
    mult = spec ? (isUnfairMode ? spec.unfair : spec.fair) : 0;
  }

  return {
    win,
    mult: win ? mult : 0,
    payoutReturn: win ? Math.round(bet.wager * (mult + 1)) : 0,
  };
}

// Keno Payout Tables (All payouts are FOR 1: totalReturn = Math.round(wager * mult))

export { SICBO_PIP_POSITIONS, SicBoDie, SICBO_TWO_DICE_COMBOS, SICBO_TOTAL_ODDS, evaluateSicBoBetOutcome };
