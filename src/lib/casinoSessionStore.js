import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, firestore, OperationType, handleFirestoreError } from '@/lib/firebaseClient';

export const CASINO_SESSIONS_STORAGE_KEY = 'casino_sessions_list_v3';
export const CASINO_ACTIVE_SESSION_KEY = 'casino_active_session_id_v3';
export const DEFAULT_STARTING_BANKROLL = 1000;

const VALID_GAMES = new Set(['blackjack', 'roulette', 'baccarat', 'craps', 'ultimateth', 'threecard', 'videopoker', 'paigow', 'mississippistud', 'sicbo', 'keno', 'letitride']);
const remoteCreatedAtCache = new Map();
const remoteCompletedIds = new Set();
const pendingWriteById = new Map();

function toSafeInt(val, fallback, min = 0) {
  const num = Number(val);
  return Number.isFinite(num) ? Math.max(min, Math.round(num)) : fallback;
}

function enqueueSessionOp(sessionId, fn) {
  const prev = pendingWriteById.get(sessionId) || Promise.resolve();
  const next = prev.then(fn, fn);
  pendingWriteById.set(
    sessionId,
    next
      .finally(() => {
        if (pendingWriteById.get(sessionId) === next) {
          pendingWriteById.delete(sessionId);
        }
      })
      .catch(() => {})
  );
  return next;
}

export function parseBankrollInput(str) {
  if (typeof str === 'number') return Math.max(0, str);
  if (!str) return 0;
  const s = String(str).trim().toLowerCase();
  if (s.endsWith('k')) {
    const num = parseFloat(s.slice(0, -1));
    return isNaN(num) ? 0 : Math.round(num * 1000);
  }
  if (s.endsWith('m')) {
    const num = parseFloat(s.slice(0, -1));
    return isNaN(num) ? 0 : Math.round(num * 1000000);
  }
  const num = parseFloat(s.replace(/[^0-9.]/g, ''));
  return isNaN(num) ? 0 : Math.round(num);
}

function sanitizeId(rawId) {
  const cleaned = String(rawId || 'session_default').replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return cleaned || 'session_default';
}

function isUntouchedDefaultSession(s) {
  return (
    s &&
    s.mode !== 'friends' &&
    (!s.roundsPlayed || s.roundsPlayed === 0) &&
    s.name === 'Main Session' &&
    s.bankroll === s.initialBankroll
  );
}

export const GAME_KEYS = ['blackjack', 'roulette', 'baccarat', 'craps', 'ultimateth', 'threecard', 'videopoker', 'paigow', 'mississippistud', 'sicbo', 'keno', 'letitride'];

export function createEmptyGameStats() {
  return {
    blackjack: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    roulette: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    baccarat: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    craps: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    ultimateth: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
    threecard: { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 },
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

function buildSessionPayload(session, uid) {
  const safeGame = VALID_GAMES.has(session.lastGame) ? session.lastGame : 'blackjack';
  const safeInitial = toSafeInt(session.initialBankroll, DEFAULT_STARTING_BANKROLL, 1);
  const safeBankroll = toSafeInt(session.bankroll, safeInitial, 0);
  const safePeak = toSafeInt(session.peakBankroll, safeInitial, 0);

  const payload = {
    id: sanitizeId(session.id),
    userId: uid,
    name: String(session.name || 'Casino Session').trim().slice(0, 120) || 'Casino Session',
    mode: session.mode === 'friends' ? 'friends' : 'single',
    houseRulesMode: session.houseRulesMode === 'rigged' ? 'rigged' : session.houseRulesMode === 'unfair' ? 'unfair' : 'fair',
    bankroll: safeBankroll,
    initialBankroll: safeInitial,
    peakBankroll: safePeak,
    biggestWin: toSafeInt(session.biggestWin, 0, 0),
    biggestLoss: toSafeInt(session.biggestLoss, 0, 0),
    roundsPlayed: Math.max(0, Math.floor(Number(session.roundsPlayed) || 0)),
    status: session.status === 'completed' ? 'completed' : 'active',
    lastGame: safeGame,
    gameStats: normalizeGameStats(session.gameStats),
    chipHistory: normalizeChipHistory(session.chipHistory, safeInitial, safeBankroll, 400),
    createdAtMs: toSafeInt(session.createdAt ?? session.createdAtMs, Date.now(), 0),
    lastPlayed: toSafeInt(session.lastPlayed, Date.now(), 0),
  };

  if (typeof session.completedAt === 'number' && session.completedAt > 0) {
    payload.completedAt = Math.round(session.completedAt);
  }

  if (payload.mode === 'friends') {
    if (typeof session.startingBankroll === 'number') {
      payload.startingBankroll = Math.max(0, Math.round(session.startingBankroll));
    }
    if (session.dealerChoice !== undefined) {
      payload.dealerChoice = String(session.dealerChoice || 'system').slice(0, 100);
    }
    if (session.assignedDealer !== undefined) {
      payload.assignedDealer = String(session.assignedDealer || 'House').slice(0, 100);
    }
    payload.dealerIsHouse = session.dealerIsHouse !== undefined ? Boolean(session.dealerIsHouse) : true;
    if (Array.isArray(session.players)) {
      payload.players = session.players.slice(0, 7).map((p, idx) => {
        const pBankroll = Math.max(0, Math.round(Number(p.bankroll) || 0));
        const pInitial = Math.max(0, Math.round(Number(p.initialBankroll) || DEFAULT_STARTING_BANKROLL));
        return {
          id: sanitizeId(p.id || `p_${idx + 1}`),
          name: String(p.name || `Player ${idx + 1}`).slice(0, 80),
          seat: Number(p.seat) || idx + 1,
          bankroll: pBankroll,
          initialBankroll: pInitial,
          peakBankroll: Math.max(0, Math.round(Number(p.peakBankroll) || DEFAULT_STARTING_BANKROLL)),
          roundsPlayed: Math.max(0, Math.floor(Number(p.roundsPlayed) || 0)),
          biggestWin: Math.max(0, Math.round(Number(p.biggestWin) || 0)),
          biggestLoss: Math.max(0, Math.round(Number(p.biggestLoss) || 0)),
          gameStats: normalizeGameStats(p.gameStats),
          chipHistory: normalizeChipHistory(p.chipHistory, pInitial, pBankroll, 200),
          status: p.status === 'completed' ? 'completed' : 'active',
        };
      });
    }
  }

  return payload;
}

function upsertRemoteCasinoSession(session) {
  const user = auth.currentUser;
  if (!user) return Promise.resolve();
  const sessionId = sanitizeId(session?.id);
  return enqueueSessionOp(sessionId, async () => {
    if (!auth.currentUser || remoteCompletedIds.has(sessionId)) return;
    const uid = auth.currentUser.uid;
    const docPath = `users/${uid}/casino_sessions/${sessionId}`;
    const docRef = doc(firestore, 'users', uid, 'casino_sessions', sessionId);
    const basePayload = buildSessionPayload(session, uid);

  let hasRemote = remoteCreatedAtCache.has(sessionId);
  if (!hasRemote) {
    try {
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        hasRemote = true;
        const data = snap.data();
        remoteCreatedAtCache.set(sessionId, data.createdAt);
        if (data.status === 'completed') {
          remoteCompletedIds.add(sessionId);
          return;
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, docPath);
    }
  }

  if (!hasRemote) {
    try {
      await setDoc(docRef, {
        ...basePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      remoteCreatedAtCache.set(sessionId, true);
      if (basePayload.status === 'completed') {
        remoteCompletedIds.add(sessionId);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, docPath);
    }
  } else {
    const updatePayload = {
      name: basePayload.name,
      bankroll: basePayload.bankroll,
      peakBankroll: basePayload.peakBankroll,
      biggestWin: basePayload.biggestWin,
      biggestLoss: basePayload.biggestLoss,
      roundsPlayed: basePayload.roundsPlayed,
      status: basePayload.status,
      lastGame: basePayload.lastGame,
      gameStats: basePayload.gameStats,
      chipHistory: basePayload.chipHistory,
      lastPlayed: basePayload.lastPlayed,
      updatedAt: serverTimestamp(),
    };
    if (basePayload.completedAt !== undefined) {
      updatePayload.completedAt = basePayload.completedAt;
    }
    if (basePayload.players !== undefined) {
      updatePayload.players = basePayload.players;
    }
    if (basePayload.dealerChoice !== undefined) {
      updatePayload.dealerChoice = basePayload.dealerChoice;
    }
    if (basePayload.assignedDealer !== undefined) {
      updatePayload.assignedDealer = basePayload.assignedDealer;
    }
    if (basePayload.dealerIsHouse !== undefined) {
      updatePayload.dealerIsHouse = basePayload.dealerIsHouse;
    }

    try {
      await updateDoc(docRef, updatePayload);
      if (basePayload.status === 'completed') {
        remoteCompletedIds.add(sessionId);
      }
    } catch (err) {
      if (err && typeof err === 'object' && 'code' in err && err.code === 'permission-denied') {
        try {
          const checkSnap = await getDoc(docRef);
          if (checkSnap.exists()) {
            const remoteData = checkSnap.data();
            if (remoteData?.status === 'completed') {
              remoteCompletedIds.add(sessionId);
              return;
            }
            // Legacy documents created under an earlier schema (missing newly required fields
            // such as houseRulesMode/initialBankroll/createdAt Timestamp or holding obsolete keys)
            // cannot pass full-document updateDoc validation; migrate cleanly via delete + create.
            if (remoteData?.userId === uid) {
              await deleteDoc(docRef);
              await setDoc(docRef, {
                ...basePayload,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              remoteCreatedAtCache.set(sessionId, true);
              if (basePayload.status === 'completed') {
                remoteCompletedIds.add(sessionId);
              }
              return;
            }
          }
        } catch (migrationErr) {
          handleFirestoreError(migrationErr, OperationType.UPDATE, docPath);
        }
      }
      handleFirestoreError(err, OperationType.UPDATE, docPath);
    }
  }
  });
}

function deleteRemoteCasinoSession(id) {
  const user = auth.currentUser;
  if (!user) return Promise.resolve();
  const sessionId = sanitizeId(id);
  return enqueueSessionOp(sessionId, async () => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    const docPath = `users/${uid}/casino_sessions/${sessionId}`;
    try {
      await deleteDoc(doc(firestore, 'users', uid, 'casino_sessions', sessionId));
      remoteCreatedAtCache.delete(sessionId);
      remoteCompletedIds.delete(sessionId);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, docPath);
    }
  });
}

export async function syncRemoteCasinoSessions() {
  const user = auth.currentUser;
  if (!user) return getCasinoSessions();

  const colPath = `users/${user.uid}/casino_sessions`;
  let snap;
  try {
    const q = query(collection(firestore, 'users', user.uid, 'casino_sessions'), where('userId', '==', user.uid));
    snap = await getDocs(q);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colPath);
  }

  if (!snap) return getCasinoSessions();
  const remoteById = new Map();
  snap.forEach((docSnap) => {
    const data = docSnap.data();
    remoteCreatedAtCache.set(docSnap.id, data.createdAt || true);
    if (data.status === 'completed') {
      remoteCompletedIds.add(docSnap.id);
    }
    remoteById.set(docSnap.id, {
      ...data,
      id: data.id || docSnap.id,
      createdAt: data.createdAtMs || (data.createdAt?.toMillis ? data.createdAt.toMillis() : Date.now()),
    });
  });

  const localSessions = getCasinoSessions();
  const mergedMap = new Map();

  remoteById.forEach((remoteSess, id) => {
    mergedMap.set(id, remoteSess);
  });

  for (const localSess of localSessions) {
    if (remoteById.size > 0 && isUntouchedDefaultSession(localSess)) {
      continue;
    }
    const existing = mergedMap.get(localSess.id);
    if (!existing) {
      mergedMap.set(localSess.id, localSess);
      if (!isUntouchedDefaultSession(localSess)) {
        upsertRemoteCasinoSession(localSess).catch(() => {});
      }
    } else if ((localSess.lastPlayed || 0) > (existing.lastPlayed || 0) && existing.status !== 'completed') {
      mergedMap.set(localSess.id, localSess);
      upsertRemoteCasinoSession(localSess).catch(() => {});
    }
  }

  const mergedList = Array.from(mergedMap.values()).sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0));

  if (mergedList.length > 0) {
    try {
      localStorage.setItem(CASINO_SESSIONS_STORAGE_KEY, JSON.stringify(mergedList));
      const activeId = localStorage.getItem(CASINO_ACTIVE_SESSION_KEY);
      if (!activeId || !mergedMap.has(activeId)) {
        localStorage.setItem(CASINO_ACTIVE_SESSION_KEY, mergedList[0].id);
      }
      window.dispatchEvent(new CustomEvent('casino_sessions_updated'));
    } catch (_) {}
  }

  return mergedList.length > 0 ? mergedList : localSessions;
}

export function persistCasinoSessions(sessions, changedSessionId = null) {
  try {
    localStorage.setItem(CASINO_SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    window.dispatchEvent(new CustomEvent('casino_sessions_updated'));
  } catch (_) {}

  if (auth.currentUser && Array.isArray(sessions)) {
    const targets = changedSessionId
      ? sessions.filter((s) => s.id === changedSessionId)
      : sessions.filter((s) => !isUntouchedDefaultSession(s));
    targets.forEach((s) => {
      if (!isUntouchedDefaultSession(s)) {
        upsertRemoteCasinoSession(s).catch(() => {});
      }
    });
  }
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
    lastGame: 'blackjack',
    gameStats: createEmptyGameStats(),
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
  initialGame = 'blackjack',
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
      lastGame: initialGame,
      gameStats: createEmptyGameStats(),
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
      lastGame: initialGame,
      gameStats: createEmptyGameStats(),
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

  if (auth.currentUser) {
    upsertRemoteCasinoSession(newSession).catch(() => {});
  }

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
    if (auth.currentUser) {
      deleteRemoteCasinoSession(id).catch(() => {});
    }
    return sessions;
  } catch (_) {
    return [];
  }
}

export function clearAllActiveCasinoSessions() {
  try {
    const all = getCasinoSessions();
    const toDelete = all.filter((s) => s.status !== 'completed' && s.bankroll > 0);
    const sessions = all.filter((s) => s.status === 'completed' || s.bankroll <= 0);
    localStorage.setItem(CASINO_SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    if (sessions.length > 0) {
      localStorage.setItem(CASINO_ACTIVE_SESSION_KEY, sessions[0].id);
    } else {
      localStorage.removeItem(CASINO_ACTIVE_SESSION_KEY);
    }
    window.dispatchEvent(new CustomEvent('casino_sessions_updated'));
    if (auth.currentUser) {
      toDelete.forEach((s) => deleteRemoteCasinoSession(s.id).catch(() => {}));
    }
    return sessions;
  } catch (_) {
    return [];
  }
}

export function clearAllCompletedCasinoSessions() {
  try {
    const all = getCasinoSessions();
    const toDelete = all.filter((s) => s.status === 'completed' || s.bankroll <= 0);
    const sessions = all.filter((s) => s.status !== 'completed' && s.bankroll > 0);
    localStorage.setItem(CASINO_SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    window.dispatchEvent(new CustomEvent('casino_sessions_updated'));
    if (auth.currentUser) {
      toDelete.forEach((s) => deleteRemoteCasinoSession(s.id).catch(() => {}));
    }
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
