export const CASINO_SESSIONS_STORAGE_KEY = 'casino_sessions_list_v3';
export const CASINO_ACTIVE_SESSION_KEY = 'casino_active_session_id_v3';
export const DEFAULT_STARTING_BANKROLL = 1000;


function toSafeInt(val, fallback, min = 0) {
  const num = Number(val);
  return Number.isFinite(num) ? Math.max(min, Math.round(num)) : fallback;
}

export { formatCurrency, formatBankroll } from './money';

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

export const GAME_KEYS = ['blackjack', 'freebet', 'spanish21', 'roulette', 'baccarat', 'craps', 'ultimateth', 'threecard', 'caribbeanstud', 'crazy4poker', 'highcardflush', 'videopoker', 'paigow', 'mississippistud', 'sicbo', 'keno', 'letitride'];

// Derived so a new game key is never silently dropped from stats or history.
const VALID_GAMES = new Set(GAME_KEYS);

export function createEmptyGameStats() {
  return {
    blackjack: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    freebet: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    spanish21: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    roulette: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    baccarat: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    craps: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    ultimateth: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    threecard: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    caribbeanstud: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    crazy4poker: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    highcardflush: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    videopoker: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    paigow: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    mississippistud: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    sicbo: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    keno: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    letitride: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
  };
}

export function normalizeChipHistory(rawHistory, initialVal = DEFAULT_STARTING_BANKROLL, currentVal = DEFAULT_STARTING_BANKROLL, maxLen = 400) {
  const safeInit = toSafeInt(initialVal, DEFAULT_STARTING_BANKROLL, 0);
  const safeCur = toSafeInt(currentVal, safeInit, 0);
  if (Array.isArray(rawHistory) && rawHistory.length > 0) {
    const cleaned = rawHistory
      .map((n) => Math.max(0, Math.round(Number(n) || 0)))
      .filter((n) => Number.isFinite(n));
    if (cleaned.length > 0) {
      return cleaned.slice(-maxLen);
    }
  }
  return safeInit === safeCur ? [safeInit] : [safeInit, safeCur];
}

export function createEmptyGameHistory() {
  const out = {};
  for (const key of GAME_KEYS) out[key] = [];
  return out;
}

export function normalizeGameHistory(raw) {
  const out = createEmptyGameHistory();
  if (!raw || typeof raw !== 'object') return out;
  for (const key of GAME_KEYS) {
    const arr = raw[key];
    if (Array.isArray(arr)) {
      out[key] = arr.map((n) => Math.round(Number(n) || 0)).slice(-400);
    }
  }
  return out;
}

// Per-game round nets, so a session can chart profit/loss for one game over time.
export function appendGameHistory(rawHistory, gameKey, nets, maxLen = 400) {
  const next = normalizeGameHistory(rawHistory);
  if (!VALID_GAMES.has(gameKey)) return next;
  const list = Array.isArray(nets) ? nets : [nets];
  const cleaned = list.map((n) => Math.round(Number(n) || 0));
  next[gameKey] = [...next[gameKey], ...cleaned].slice(-maxLen);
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
        const migrated = parsed.map((s) => {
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

  const defaultSession = {
    id: 'session_' + Date.now(),
    name: 'Main Session',
    mode: 'single',
    houseRulesMode: 'fair',
    bankroll: DEFAULT_STARTING_BANKROLL,
    initialBankroll: DEFAULT_STARTING_BANKROLL,
    peakBankroll: DEFAULT_STARTING_BANKROLL,
    status: 'active',
    biggestWin: 0,
    biggestLoss: 0,
    roundsPlayed: 0,
    lastGame: null,
    gameStats: createEmptyGameStats(),
    gameHistory: createEmptyGameHistory(),
    chipHistory: [DEFAULT_STARTING_BANKROLL],
    createdAt: Date.now(),
    lastPlayed: Date.now(),
  };

  try {
    localStorage.setItem(CASINO_SESSIONS_STORAGE_KEY, JSON.stringify([defaultSession]));
    localStorage.setItem(CASINO_ACTIVE_SESSION_KEY, defaultSession.id);
  } catch (_) {}

  return [defaultSession];
}

export function getActiveCasinoSessionId() {
  try {
    const activeId = localStorage.getItem(CASINO_ACTIVE_SESSION_KEY);
    if (activeId) return activeId;
  } catch (_) {}
  const list = getCasinoSessions();
  return list[0]?.id || 'session_default';
}

export function setActiveCasinoSessionId(id) {
  try {
    localStorage.setItem(CASINO_ACTIVE_SESSION_KEY, id);
    window.dispatchEvent(new CustomEvent('casino_sessions_updated'));
  } catch (_) {}
}

export function createCasinoSession({
  name,
  mode = 'single',
  startingBankroll = DEFAULT_STARTING_BANKROLL,
  initialGame = null,
  houseRulesMode = 'fair',
  players = [],
  dealerChoice = 'system',
  assignedDealer = 'House',
  dealerIsHouse = true,
}) {
  const sessions = getCasinoSessions();
  const isPristineDefault =
    sessions.length === 1 &&
    (!sessions[0].roundsPlayed || sessions[0].roundsPlayed === 0) &&
    (sessions[0].name === 'Main Session' || sessions[0].name?.startsWith('Solo Lounge'));

  let newSession;

  if (mode === 'friends') {
    const validPlayers = players.map((p, i) => {
      const b = parseBankrollInput(p.bankroll) || startingBankroll || DEFAULT_STARTING_BANKROLL;
      return {
        id: p.id || 'p_' + Date.now() + '_' + i,
        name: (p.name || '').trim() || `Player ${i + 1}`,
        seat: i + 1,
        bankroll: b,
        initialBankroll: b,
        peakBankroll: b,
        roundsPlayed: 0,
        biggestWin: 0,
        biggestLoss: 0,
        gameStats: createEmptyGameStats(),
        gameHistory: createEmptyGameHistory(),
        chipHistory: [b],
        status: 'active',
      };
    });

    let finalDealer = 'House';
    if (dealerChoice === 'random') {
      const rIdx = Math.floor(Math.random() * validPlayers.length);
      finalDealer = validPlayers[rIdx].name;
    } else if (dealerChoice !== 'system') {
      finalDealer = dealerChoice;
    }

    const sessionTitle = (name || '').trim() || 'Casino Night';
    const totalStartBal = validPlayers.reduce((sum, p) => sum + p.bankroll, 0);

    newSession = {
      id: 'session_' + Date.now(),
      name: sessionTitle,
      mode: 'friends',
      houseRulesMode: houseRulesMode || 'fair',
      bankroll: totalStartBal,
      initialBankroll: totalStartBal,
      peakBankroll: totalStartBal,
      status: 'active',
      startingBankroll: validPlayers[0]?.bankroll || startingBankroll,
      dealerChoice,
      assignedDealer: finalDealer,
      dealerIsHouse: !!dealerIsHouse,
      players: validPlayers,
      roundsPlayed: 0,
      lastGame: initialGame || null,
      gameStats: createEmptyGameStats(),
      gameHistory: createEmptyGameHistory(),
      chipHistory: [totalStartBal],
      createdAt: Date.now(),
      lastPlayed: Date.now(),
    };
  } else {
    const startBal = parseBankrollInput(startingBankroll) || DEFAULT_STARTING_BANKROLL;
    const sessionTitle =
      (name || '').trim() ||
      (isPristineDefault || sessions.length <= 1 ? 'Main Session' : `Solo Lounge ${sessions.length + 1}`);

    newSession = {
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
      createdAt: Date.now(),
      lastPlayed: Date.now(),
    };
  }

  const existingSessions = isPristineDefault ? [] : sessions.filter((s) => s.id !== newSession.id);
  const updated = [newSession, ...existingSessions];
  try {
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
