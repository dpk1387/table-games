function baccaratCardValue(rank) {
  if (['10', 'J', 'Q', 'K'].includes(rank)) return 0;
  if (rank === 'A') return 1;
  return Number(rank) || 0;
}

function baccaratHandTotal(cards) {
  if (!cards || cards.length === 0) return 0;
  const sum = cards.reduce((acc, c) => acc + baccaratCardValue(c.rank), 0);
  return sum % 10;
}

// ROULETTE GRID HELPERS

export { baccaratCardValue, baccaratHandTotal };
