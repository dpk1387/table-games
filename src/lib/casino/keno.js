const KENO_PAYOUTS_FAIR = {
  1: { 1: 3 },
  2: { 2: 12 },
  3: { 2: 1, 3: 42 },
  4: { 2: 1, 3: 3, 4: 120 },
  5: { 3: 1, 4: 12, 5: 800 },
  6: { 3: 1, 4: 3, 5: 75, 6: 1500 },
  7: { 4: 1, 5: 20, 6: 350, 7: 5000 },
  8: { 5: 10, 6: 80, 7: 1500, 8: 10000 },
  9: { 5: 5, 6: 45, 7: 300, 8: 4000, 9: 10000 },
  10: { 0: 5, 5: 2, 6: 20, 7: 140, 8: 1000, 9: 4500, 10: 10000 },
};

const KENO_PAYOUTS_UNFAIR = {
  1: { 1: 3 },
  2: { 2: 10 },
  3: { 2: 1, 3: 35 },
  4: { 2: 0.5, 3: 2, 4: 90 },
  5: { 3: 1, 4: 10, 5: 500 },
  6: { 3: 1, 4: 2, 5: 50, 6: 1000 },
  7: { 4: 1, 5: 12, 6: 200, 7: 2500 },
  8: { 5: 5, 6: 50, 7: 750, 8: 5000 },
  9: { 5: 3, 6: 25, 7: 150, 8: 2000, 9: 5000 },
  10: { 5: 1, 6: 10, 7: 60, 8: 400, 9: 2000, 10: 5000 },
};

function pickRandomKenoNumbers(count, maxNum = 80) {
  const cap = Math.min(80, Math.max(10, Math.round(maxNum || 80)));
  const safeCount = Math.min(cap, Math.max(1, Math.round(count || 1)));
  const pool = Array.from({ length: cap }, (_, idx) => idx + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, safeCount).sort((a, b) => a - b);
}

function draw20KenoNumbers(drawCount = 20, maxNum = 80) {
  const cap = Math.min(80, Math.max(10, Math.round(maxNum || 80)));
  const pool = Array.from({ length: cap }, (_, idx) => idx + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(cap, Math.max(1, drawCount)));
}

function evaluateKenoOutcome(spotsCount, catchesCount, wager, isUnfairMode) {
  const table = isUnfairMode ? KENO_PAYOUTS_UNFAIR : KENO_PAYOUTS_FAIR;
  const spotMap = table[spotsCount] || {};
  const mult = Number(spotMap[catchesCount] || 0);
  const payoutReturn = mult > 0 ? Math.round(wager * mult) : 0;
  const netProfit = Math.round(payoutReturn - wager);
  return {
    mult,
    payoutReturn,
    netProfit,
    isWin: mult > 0,
  };
}

export { KENO_PAYOUTS_FAIR, KENO_PAYOUTS_UNFAIR, pickRandomKenoNumbers, draw20KenoNumbers, evaluateKenoOutcome };
