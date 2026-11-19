const ROULETTE_NUMBERS = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26
];
// ROULETTE WHEEL NUMBERS (Double Zero American Wheel for Unfair Mode)
const AMERICAN_ROULETTE_NUMBERS = [
  0, 28, 9, 26, 30, 11, 7, 20, 32, 17, 5, 22, 34, 15, 3, 24, 36, 13, 1, '00', 27, 10, 25, 29, 12, 8, 19, 31, 18, 6, 21, 33, 16, 4, 23, 35, 14, 2
];
// ROULETTE WHEEL NUMBERS (Triple Zero Wheel for Rigged Mode)
const TRIPLE_ZERO_ROULETTE_NUMBERS = ['000', ...AMERICAN_ROULETTE_NUMBERS];
// ROULETTE WHEEL NUMBERS (No Zero Wheel for Advantage Mode)
const NO_ZERO_ROULETTE_NUMBERS = [
  32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26
];
const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

function isRedNumber(n) {
  return RED_NUMBERS.has(n);
}

// Advantage roulette pays a 2% bonus on every win, rounded to the smallest chip.
function rouletteWinAmount(wager, multiplier, advantage, chip) {
  const win = Math.round(wager * (multiplier + 1));
  if (!advantage || win <= 0) return win;
  const denom = Math.max(1, Math.round(chip || 1));
  return win + Math.round((win * 0.02) / denom) * denom;
}

function getStraightNum(r, c) {
  return (c - 1) * 3 + r;
}

function getVertSplitNums(r, c) {
  const n1 = getStraightNum(r, c);
  const n2 = getStraightNum(r + 1, c);
  return [n1, n2].sort((a, b) => a - b);
}

function getHorizSplitNums(r, c) {
  const n1 = getStraightNum(r, c);
  const n2 = getStraightNum(r, c + 1);
  return [n1, n2].sort((a, b) => a - b);
}

function getCornerNums(r, c) {
  const n1 = getStraightNum(r, c);
  const n2 = getStraightNum(r + 1, c);
  const n3 = getStraightNum(r, c + 1);
  const n4 = getStraightNum(r + 1, c + 1);
  return [n1, n2, n3, n4].sort((a, b) => a - b);
}

function getStreetNums(c) {
  const n1 = getStraightNum(1, c);
  const n2 = getStraightNum(2, c);
  const n3 = getStraightNum(3, c);
  return [n1, n2, n3];
}

function getSixLineNums(c) {
  return [...getStreetNums(c), ...getStreetNums(c + 1)].sort((a, b) => a - b);
}

// BLACKJACK SIDE BET EVALUATIONS

export { ROULETTE_NUMBERS, AMERICAN_ROULETTE_NUMBERS, TRIPLE_ZERO_ROULETTE_NUMBERS, NO_ZERO_ROULETTE_NUMBERS, RED_NUMBERS, isRedNumber, rouletteWinAmount, getStraightNum, getVertSplitNums, getHorizSplitNums, getCornerNums, getStreetNums, getSixLineNums };
