/**
 * Persistent store for the single active House Deck Heist run.
 *
 * Kept outside React so both the heist page and the game table read and write
 * the same run, and so a reload never loses progress.
 */
const RUN_KEY = 'casino_heist_run_v1';
const BEST_KEY = 'casino_heist_best_v1';

const listeners = new Set();

function readBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    return raw ? JSON.parse(raw) : { bestCards: 0, bestRound: 0, runs: 0, wins: 0 };
  } catch {
    return { bestCards: 0, bestRound: 0, runs: 0, wins: 0 };
  }
}

function readRun() {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    const run = raw ? JSON.parse(raw) : null;
    if (!run) return null;
    // Runs saved before the three-objective slots keep their cards and bankroll,
    // but their old two-bar counters no longer describe the new objectives.
    if (run.version !== 2) return { ...run, version: 2, progress: {} };
    return run;
  } catch {
    return null;
  }
}

let cache = readRun();
let bestCache = readBest();

function emit() {
  for (const listener of listeners) listener();
}

export function getHeistRun() {
  return cache;
}

export function getHeistBest() {
  return bestCache;
}

export function setHeistRun(run) {
  cache = run;
  try {
    if (run) localStorage.setItem(RUN_KEY, JSON.stringify(run));
    else localStorage.removeItem(RUN_KEY);
  } catch {
    /* storage full or unavailable — keep the in-memory run */
  }
  emit();
  return run;
}

export function updateHeistRun(updater) {
  const current = cache;
  if (!current) return null;
  const next = typeof updater === 'function' ? updater(current) : updater;
  if (!next || next === current) return current;
  return setHeistRun(next);
}

export function clearHeistRun() {
  return setHeistRun(null);
}

export function recordHeistFinished(run) {
  const best = readBest();
  bestCache = {
    bestCards: Math.max(best.bestCards || 0, run?.bestCards || 0),
    bestRound: Math.max(best.bestRound || 0, run?.bestRound || 0),
    runs: (best.runs || 0) + 1,
    wins: (best.wins || 0) + (run?.status === 'won' ? 1 : 0),
  };
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(bestCache));
  } catch {
    /* ignore */
  }
}

export function subscribeHeist(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
