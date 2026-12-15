import { ACTIVE_CHALLENGE_RUN_KEY } from './casino/challenges';

export const CASINO_SESSIONS_STORAGE_KEY = 'casino_sessions_list_v3';
export const CASINO_ACTIVE_SESSION_KEY = 'casino_active_session_id_v3';
export const DEFAULT_STARTING_BANKROLL = 1000;


function toSafeInt(val, fallback, min = 0) {
  const num = Number(val);
  return Number.isFinite(num) ? Math.max(min, Math.round(num)) : fallback;
}

export { formatCurrency, formatBankroll } from './money';

// A session and a challenge run are separate tables. Starting a session ends any
// live challenge run so the table cannot reopen inside a challenge.
export function clearActiveChallengeRun() {
  try {
    localStorage.removeItem(ACTIVE_CHALLENGE_RUN_KEY);
  } catch (_) {}
}

export function parseBankrollInput(str) {
  if (typeof str === 'number') return Math.max(0, Math.round(str));
  if (!str) return 0;
  const s = String(str).replace(/,/g, '').trim().toLowerCase();
  if (s.endsWith('b')) {
    const num = parseFloat(s.slice(0, -1));
    return isNaN(num) ? 0 : Math.round(num * 1000000000);
  }
  if (s.endsWith('m')) {
    const num = parseFloat(s.slice(0, -1));
    return isNaN(num) ? 0 : Math.round(num * 1000000);
  }
  if (s.endsWith('k')) {
    const num = parseFloat(s.slice(0, -1));
    return isNaN(num) ? 0 : Math.round(num * 1000);
  }
  const num = parseFloat(s.replace(/[^0-9.]/g, ''));
  return isNaN(num) ? 0 : Math.round(num);
}

export const GAME_KEYS = ['blackjack', 'freebet', 'spanish21', 'powerblackjack', 'blackjackswitch', 'doubledownmadness', 'roulette', 'baccarat', 'craps', 'ultimateth', 'threecard', 'caribbeanstud', 'casinoholdem', 'crazy4poker', 'highcardflush', 'djwild', 'casinowar', 'videopoker', 'doubledoublebonus', 'tripledoublebonus', 'deuceswild', 'paigow', 'mississippistud', 'sicbo', 'keno', 'letitride', 'reddog'];

// Derived so a new game key is never silently dropped from stats or history.
const VALID_GAMES = new Set(GAME_KEYS);

export function createEmptyGameStats() {
  return {
    blackjack: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    freebet: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    spanish21: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    powerblackjack: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    blackjackswitch: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    doubledownmadness: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    roulette: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    baccarat: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    craps: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    ultimateth: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    threecard: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    caribbeanstud: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    casinoholdem: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    crazy4poker: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    highcardflush: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    djwild: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    casinowar: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    videopoker: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    doubledoublebonus: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    tripledoublebonus: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    deuceswild: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    paigow: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    mississippistud: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    sicbo: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    keno: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    letitride: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    reddog: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
  };
}

export function normalizeChipHistory(rawHistory, initialVal = DEFAULT_STARTING_BANKROLL, currentVal = DEFAULT_STARTING_BANKROLL, maxLen = null) {
  const safeInit = toSafeInt(initialVal, DEFAULT_STARTING_BANKROLL, 0);
  const safeCur = toSafeInt(currentVal, safeInit, 0);
  if (Array.isArray(rawHistory) && rawHistory.length > 0) {
    const cleaned = rawHistory
      .map((n) => Math.max(0, Math.round(Number(n) || 0)))
      .filter((n) => Number.isFinite(n));
    if (cleaned.length > 0) {
      return typeof maxLen === 'number' && maxLen > 0 ? cleaned.slice(-maxLen) : cleaned;
    }
  }
  return safeInit === safeCur ? [safeInit] : [safeInit, safeCur];
}

export function computeNiceYAxis(minVal, maxVal, { clampZero = false } = {}) {
  let lo = Number.isFinite(minVal) ? minVal : 0;
  let hi = Number.isFinite(maxVal) ? maxVal : lo;
  if (lo > hi) [lo, hi] = [hi, lo];
  if (clampZero) {
    lo = Math.max(0, lo);
    hi = Math.max(lo, hi);
  }

  const rawSpan = hi - lo;
  if (rawSpan <= 0) {
    const base = Math.max(10, Math.abs(lo) * 0.08);
    const pow = Math.pow(10, Math.floor(Math.log10(base)));
    const niceSteps = [1, 2, 5, 10].map((m) => m * pow);
    const step = Math.max(1, niceSteps.find((s) => s >= base) || 10);
    const center = Math.round(lo / step) * step;
    let minY = center - step;
    let maxY = center + step;
    if (clampZero && minY < 0) {
      minY = 0;
      maxY = Math.max(step * 2, hi + step);
    }
    const ticks = [];
    for (let v = minY; v <= maxY + step * 0.001; v += step) ticks.push(Math.round(v));
    return { minY, maxY, yRange: Math.max(1, maxY - minY), ticks };
  }

  const roughStep = rawSpan / 4;
  const pow = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const candidates = [];
  for (const p of [pow / 10, pow, pow * 10]) {
    for (const m of [1, 2, 2.5, 5]) {
      const step = Math.round(m * p * 1e6) / 1e6;
      if (step >= 1 && Number.isInteger(step)) {
        candidates.push(step);
      }
    }
  }
  const uniqueSteps = Array.from(new Set(candidates)).sort((a, b) => a - b);
  if (uniqueSteps.length === 0) uniqueSteps.push(Math.max(1, Math.ceil(rawSpan / 3)));

  let best = null;
  for (const step of uniqueSteps) {
    let minY = Math.floor(lo / step) * step;
    if (clampZero) minY = Math.max(0, minY);
    const maxY = Math.ceil(hi / step) * step;
    if (maxY <= minY) continue;
    const intervals = Math.round((maxY - minY) / step);
    if (intervals < 2 || intervals > 5) continue;
    const spanY = maxY - minY;
    const intervalPenalty = Math.abs(intervals - 4) * 0.001;
    const score = spanY * (1 + intervalPenalty);
    if (!best || score < best.score) {
      best = { minY, maxY, step, intervals, score };
    }
  }

  if (!best) {
    const step = uniqueSteps[uniqueSteps.length - 1];
    let minY = Math.floor(lo / step) * step;
    if (clampZero) minY = Math.max(0, minY);
    const maxY = Math.max(minY + step * 2, Math.ceil(hi / step) * step);
    best = { minY, maxY, step };
  }

  const ticks = [];
  for (let v = best.minY; v <= best.maxY + best.step * 0.001; v += best.step) {
    ticks.push(Math.round(v));
  }
  return {
    minY: best.minY,
    maxY: best.maxY,
    yRange: Math.max(1, best.maxY - best.minY),
    ticks,
  };
}

export function createEmptyGameHistory() {
  const out = {};
  for (const key of GAME_KEYS) out[key] = [];
  return out;
}

export function normalizeGameHistory(raw, maxLen = null) {
  const out = createEmptyGameHistory();
  if (!raw || typeof raw !== 'object') return out;
  for (const key of GAME_KEYS) {
    const arr = raw[key];
    if (Array.isArray(arr)) {
      const mapped = arr.map((n) => Math.round(Number(n) || 0));
      out[key] = typeof maxLen === 'number' && maxLen > 0 ? mapped.slice(-maxLen) : mapped;
    }
  }
  return out;
}

// Per-game round nets, so a session can chart profit/loss for one game over time.
export function appendGameHistory(rawHistory, gameKey, nets, maxLen = null) {
  const next = normalizeGameHistory(rawHistory);
  if (!VALID_GAMES.has(gameKey)) return next;
  const list = Array.isArray(nets) ? nets : [nets];
  const cleaned = list.map((n) => Math.round(Number(n) || 0));
  const combined = [...next[gameKey], ...cleaned];
  next[gameKey] = typeof maxLen === 'number' && maxLen > 0 ? combined.slice(-maxLen) : combined;
  return next;
}

export function normalizeGameStats(raw) {
  const out = createEmptyGameStats();
  if (!raw || typeof raw !== 'object') return out;
  for (const key of GAME_KEYS) {
    const entry = raw[key];
    if (entry && typeof entry === 'object') {
      const mainNet = Math.round(Number(entry.mainNet) || 0);
      const sideNet = Math.round(Number(entry.sideNet) || 0);
      const totalNet = entry.totalNet !== undefined ? Math.round(Number(entry.totalNet) || 0) : mainNet + sideNet;
      out[key] = {
        rounds: Math.max(0, Math.floor(Number(entry.rounds) || 0)),
        mainNet,
        sideNet,
        totalNet,
      };
    }
  }
  return out;
}

export function addGameStatDelta(existingStats, gameKey, mainNetDelta = 0, sideNetDelta = 0, roundsDelta = 1) {
  const next = normalizeGameStats(existingStats);
  if (!VALID_GAMES.has(gameKey)) return next;
  const cur = next[gameKey];
  const m = Math.round(Number(mainNetDelta) || 0);
  const s = Math.round(Number(sideNetDelta) || 0);
  const newMain = cur.mainNet + m;
  const newSide = cur.sideNet + s;
  next[gameKey] = {
    rounds: Math.max(0, cur.rounds + Math.max(0, Math.floor(Number(roundsDelta) || 0))),
    mainNet: newMain,
    sideNet: newSide,
    totalNet: newMain + newSide,
  };
  return next;
}

export function persistCasinoSessions(sessions, _changedSessionId = null) {
  try {
    localStorage.setItem(CASINO_SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    window.dispatchEvent(new CustomEvent('casino_sessions_updated'));
  } catch (_) {}
}

export function getCasinoSessions() {
  try {
    const raw = localStorage.getItem(CASINO_SESSIONS_STORAGE_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const migrated = parsed
          .filter((s) => s && !s.challengeId && s.mode !== 'challenge' && s.mode !== 'friends')
          .map((s) => {
            if (s.initialBankroll === 200 && (s.roundsPlayed === 0 || !s.roundsPlayed) && s.bankroll === 200) {
              return {
                ...s,
                bankroll: DEFAULT_STARTING_BANKROLL,
                initialBankroll: DEFAULT_STARTING_BANKROLL,
                peakBankroll: DEFAULT_STARTING_BANKROLL,
              };
            }
            return s;
          });
        return migrated;
      }
    }
  } catch (_) {}

  // Nothing saved yet: return no sessions. Opening the casino must never create
  // a session (or bankroll) on its own.
  return [];
}

export function getActiveCasinoSessionId() {
  try {
    const activeId = localStorage.getItem(CASINO_ACTIVE_SESSION_KEY);
    if (activeId) return activeId;
  } catch (_) {}
  const list = getCasinoSessions();
  return list[0]?.id || null;
}

export function setActiveCasinoSessionId(id) {
  try {
    if (id) clearActiveChallengeRun();
    localStorage.setItem(CASINO_ACTIVE_SESSION_KEY, id);
    window.dispatchEvent(new CustomEvent('casino_sessions_updated'));
  } catch (_) {}
}

export function createEmptyBetStats() {
  return {};
}

export function addBetStatEntries(existingBetStats, entries) {
  const next = { ...(existingBetStats || {}) };
  for (const e of entries || []) {
    const game = e.game || 'unknown';
    const name = e.name || 'Main';
    const wager = Math.max(0, Math.round(Number(e.wager) || 0));
    const net = Math.round(Number(e.net) || 0);
    if (wager <= 0 && net === 0) continue;
    const key = `${game}:${name}`;
    const prev = next[key] || { game, name, plays: 0, wins: 0, pushes: 0, losses: 0, net: 0, wagered: 0, biggestWin: 0, winNet: 0 };
    prev.plays += 1;
    if (net > 0) prev.wins += 1; else if (net < 0) prev.losses += 1; else prev.pushes += 1;
    prev.net += net;
    prev.winNet = (prev.winNet || 0) + (net > 0 ? net : 0);
    prev.wagered += wager;
    if (net > prev.biggestWin) prev.biggestWin = net;
    next[key] = prev;
  }
  return next;
}

export function createCasinoSession({
  name,
  startingBankroll = DEFAULT_STARTING_BANKROLL,
  initialGame = null,
  houseRulesMode = 'fair',
}) {
  const sessions = getCasinoSessions();
  const isPristineDefault =
    sessions.length === 1 &&
    (!sessions[0].roundsPlayed || sessions[0].roundsPlayed === 0) &&
    (sessions[0].name === 'Main Session' || sessions[0].name?.startsWith('Solo Lounge'));

  const startBal = parseBankrollInput(startingBankroll) || DEFAULT_STARTING_BANKROLL;
  const sessionTitle =
    (name || '').trim() ||
    (isPristineDefault || sessions.length <= 1 ? 'Main Session' : `Solo Lounge ${sessions.length + 1}`);

  const newSession = {
    id: 'session_' + Date.now(),
    name: sessionTitle,
    mode: 'single',
    houseRulesMode: houseRulesMode || 'fair',
    bankroll: startBal,
    initialBankroll: startBal,
    peakBankroll: startBal,
    status: 'active',
    biggestWin: 0,
    biggestLoss: 0,
    roundsPlayed: 0,
    lastGame: initialGame || null,
    gameStats: createEmptyGameStats(),
    gameHistory: createEmptyGameHistory(),
    chipHistory: [startBal],
    betStats: createEmptyBetStats(),
    createdAt: Date.now(),
    lastPlayed: Date.now(),
  };

  const existingSessions = isPristineDefault ? [] : sessions.filter((s) => s.id !== newSession.id);
  const updated = [newSession, ...existingSessions];
  try {
    clearActiveChallengeRun();
    localStorage.setItem(CASINO_SESSIONS_STORAGE_KEY, JSON.stringify(updated));
    localStorage.setItem(CASINO_ACTIVE_SESSION_KEY, newSession.id);
    window.dispatchEvent(new CustomEvent('casino_sessions_updated'));
  } catch (_) {}

  return newSession;
}

export function deleteCasinoSession(id) {
  try {
    const sessions = getCasinoSessions().filter((s) => s.id !== id);
    localStorage.setItem(CASINO_SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    const activeId = localStorage.getItem(CASINO_ACTIVE_SESSION_KEY);
    if (activeId === id) {
      const nextId = sessions[0]?.id || '';
      localStorage.setItem(CASINO_ACTIVE_SESSION_KEY, nextId);
    }
    window.dispatchEvent(new CustomEvent('casino_sessions_updated'));
    return sessions;
  } catch (_) {
    return [];
  }
}

export function clearAllActiveCasinoSessions() {
  try {
    const all = getCasinoSessions();
    const sessions = all.filter((s) => s.status === 'completed' || s.bankroll <= 0);
    localStorage.setItem(CASINO_SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    if (sessions.length > 0) {
      localStorage.setItem(CASINO_ACTIVE_SESSION_KEY, sessions[0].id);
    } else {
      localStorage.removeItem(CASINO_ACTIVE_SESSION_KEY);
    }
    window.dispatchEvent(new CustomEvent('casino_sessions_updated'));
    return sessions;
  } catch (_) {
    return [];
  }
}

export function clearAllCompletedCasinoSessions() {
  try {
    const all = getCasinoSessions();
    const sessions = all.filter((s) => s.status !== 'completed' && s.bankroll > 0);
    localStorage.setItem(CASINO_SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    window.dispatchEvent(new CustomEvent('casino_sessions_updated'));
    return sessions;
  } catch (_) {
    return [];
  }
}

export function subscribeCasinoSessions(callback) {
  const handler = () => callback(getCasinoSessions());
  window.addEventListener('casino_sessions_updated', handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener('casino_sessions_updated', handler);
    window.removeEventListener('storage', handler);
  };
}
