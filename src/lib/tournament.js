// Seeded tournament runs (#1): everyone who enters the same code on the same
// game + mode gets the identical shoe sequence, so results are comparable
// head-to-head. Scores travel as short result codes you can paste anywhere.

export const TOURNAMENT_STORAGE_KEY = 'casino_tournament_v1';
export const TOURNAMENT_GAMES = ['blackjack', 'spanish21', 'freebet', 'powerblackjack'];
export const TOURNAMENT_ROUND_OPTIONS = [10, 25, 50, 100];

function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// mulberry32: small deterministic PRNG, good enough to shuffle a shoe.
export function createSeededRng(seedStr) {
  let a = hashSeed(String(seedStr)) || 1;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function generateTournamentCode(rng = Math.random) {
  let code = 'T';
  for (let i = 0; i < 5; i++) code += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length) % CODE_ALPHABET.length];
  return code;
}

export function tournamentSeedKey(t) {
  if (!t || !t.code) return '';
  return `tournament:${t.code}:${t.game}:${t.mode}`;
}

export function createTournament({ code, game, mode, rounds }) {
  return {
    code,
    game,
    mode: mode || 'fair',
    rounds: Number(rounds) || 25,
    played: 0,
    net: 0,
    startedAt: Date.now(),
    finished: false,
    resultCode: '',
  };
}

export function scoreTournamentRound(t, netDelta) {
  if (!t || t.finished) return t;
  const played = (t.played || 0) + 1;
  const net = (t.net || 0) + (Number(netDelta) || 0);
  const finished = played >= t.rounds;
  const next = { ...t, played, net, finished };
  if (finished) next.resultCode = encodeResultCode(next);
  return next;
}

function toBase64Url(text) {
  const b64 = (typeof Buffer !== 'undefined')
    ? Buffer.from(text, 'utf8').toString('base64')
    : btoa(unescape(encodeURIComponent(text)));
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text) {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  return (typeof Buffer !== 'undefined')
    ? Buffer.from(padded, 'base64').toString('utf8')
    : decodeURIComponent(escape(atob(padded)));
}

export function encodeResultCode(t) {
  const payload = { v: 1, code: t.code, game: t.game, mode: t.mode, rounds: t.rounds, played: t.played, net: t.net };
  return `TCR-${toBase64Url(JSON.stringify(payload))}`;
}

export function decodeResultCode(text) {
  try {
    const clean = String(text || '').trim().replace(/^TCR-/, '');
    const payload = JSON.parse(fromBase64Url(clean));
    if (!payload || payload.v !== 1 || !payload.code || !payload.game) return null;
    return payload;
  } catch (_) {
    return null;
  }
}

export function normalizeTournamentCode(text) {
  return String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
}

export function loadTournament() {
  try {
    const raw = localStorage.getItem(TOURNAMENT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export function saveTournament(t) {
  try {
    if (t) localStorage.setItem(TOURNAMENT_STORAGE_KEY, JSON.stringify(t));
    else localStorage.removeItem(TOURNAMENT_STORAGE_KEY);
  } catch (_) { /* storage unavailable */ }
}

export function encodeSetupCode(t) {
  const payload = { v: 1, code: t.code, game: t.game, mode: t.mode, rounds: t.rounds };
  return `TCS-${toBase64Url(JSON.stringify(payload))}`;
}

export function decodeSetupCode(text) {
  try {
    const clean = String(text || '').trim().replace(/^TCS-/, '');
    const payload = JSON.parse(fromBase64Url(clean));
    if (!payload || payload.v !== 1 || !payload.code || !payload.game) return null;
    if (!TOURNAMENT_GAMES.includes(payload.game)) return null;
    return payload;
  } catch (_) {
    return null;
  }
}
