// Per-game bet memory in solo mode: the last wager layout for a game is
// kept in localStorage so leaving and returning to a table (or reloading)
// restores your usual bets instead of starting from zero. Heist and
// challenge runs never read or write this — their limits are their own.

const BET_MEMORY_KEY = 'casino_bet_memory_v1';

function readAll() {
  try {
    return JSON.parse(window.localStorage.getItem(BET_MEMORY_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveLastBets(gameKey, bets) {
  if (!gameKey || !bets || typeof bets !== 'object') return;
  try {
    const all = readAll();
    all[gameKey] = bets;
    window.localStorage.setItem(BET_MEMORY_KEY, JSON.stringify(all));
  } catch { /* storage unavailable */ }
}

export function loadLastBets(gameKey) {
  if (!gameKey) return null;
  return readAll()[gameKey] || null;
}
