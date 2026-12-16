import { useEffect, useState } from 'react';

export const APP_SETTINGS_STORAGE_KEY = 'casino_app_settings_v1';
export const APP_SETTINGS_EVENT = 'casino-app-settings-changed';

const DEFAULT_SETTINGS = { helpMode: false, deckColors: '2', largeText: false, highContrast: false, colorblindDeck: false, reduceMotion: false };

/**
 * Card suit colour classes. Two-colour decks (the default) are the classic
 * red/black. Four-colour decks give diamonds blue and clubs green so every
 * suit reads at a glance.
 */
export function suitTextClass(suit, fourColor, colorblind = false) {
  if (colorblind) {
    // Okabe-Ito-inspired palette: distinguishable under red-green colour blindness.
    if (suit === 'h') return 'text-amber-600';
    if (suit === 'd') return 'text-sky-700';
    if (suit === 'c') return 'text-emerald-600';
    return 'text-purple-800';
  }
  if (fourColor === '4') {
    if (suit === 'h') return 'text-red-600';
    if (suit === 'd') return 'text-blue-600';
    if (suit === 'c') return 'text-green-700';
    return 'text-slate-950';
  }
  return suit === 'h' || suit === 'd' ? 'text-red-600' : 'text-slate-950';
}

export function loadAppSettings() {
  try {
    const raw = window.localStorage.getItem(APP_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveAppSettings(patch) {
  const next = { ...loadAppSettings(), ...patch };
  try {
    window.localStorage.setItem(APP_SETTINGS_STORAGE_KEY, JSON.stringify(next));
  } catch { /* storage unavailable */ }
  window.dispatchEvent(new CustomEvent(APP_SETTINGS_EVENT, { detail: next }));
  return next;
}

export function useAppSettings() {
  const [settings, setSettings] = useState(loadAppSettings);
  useEffect(() => {
    const onChange = (e) => setSettings(e.detail || loadAppSettings());
    window.addEventListener(APP_SETTINGS_EVENT, onChange);
    window.addEventListener('storage', onChange);
    return () => {
      window.removeEventListener(APP_SETTINGS_EVENT, onChange);
      window.removeEventListener('storage', onChange);
    };
  }, []);
  return settings;
}

export function useHelpMode() {
  return !!useAppSettings().helpMode;
}

// ---- Save-data export / import (all casino + heist keys) ----

const SAVE_KEY_PREFIXES = ['casino_', 'heist_', 'casino_app_settings'];

export function collectSaveData() {
  const data = {};
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (key && SAVE_KEY_PREFIXES.some((p) => key.startsWith(p))) {
      try { data[key] = JSON.parse(window.localStorage.getItem(key)); } catch { data[key] = window.localStorage.getItem(key); }
    }
  }
  return { app: 'table-games', exportedAt: new Date().toISOString(), version: 1, data };
}

export function applySaveData(payload) {
  if (!payload || payload.app !== 'table-games' || !payload.data || typeof payload.data !== 'object') {
    throw new Error('That file is not a table-games save file.');
  }
  for (const [key, value] of Object.entries(payload.data)) {
    if (!SAVE_KEY_PREFIXES.some((p) => key.startsWith(p))) continue;
    window.localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
  }
}
