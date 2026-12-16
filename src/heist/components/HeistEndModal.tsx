import React, { useState } from 'react';
import { AlertTriangle, Award, LogOut, RotateCcw, Skull } from 'lucide-react';
import { GAME_REGISTRY, PERK_VALUES, STARTING_BANKROLL } from '../config';
import type { HeistRunState } from '../types';
import type { HeistRunOutcomeStatus } from '../useHeistRun';

export interface HeistEndModalProps {
  runState: HeistRunState | null;
  runOutcomeStatus: HeistRunOutcomeStatus;
  unlockedBaseCount: number;
  totalUnlockedCount: number;
  onStartNewRun: (seed?: number) => void;
  onExitToMenu: () => void;
}

function parseOptionalSeed(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  if (Number.isFinite(parsed)) {
    return Math.trunc(parsed);
  }
  let hash = 2166136261;
  for (let i = 0; i < trimmed.length; i += 1) {
    hash ^= trimmed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export default function HeistEndModal({
  runState,
  runOutcomeStatus,
  unlockedBaseCount,
  totalUnlockedCount,
  onStartNewRun,
  onExitToMenu,
}: HeistEndModalProps) {
  const [seedInput, setSeedInput] = useState('');

  if (!runState || runOutcomeStatus === 'in_progress') {
    return null;
  }

  const unlockedVaultCount = runState.vault.cards.filter((c) => c.isUnlocked).length;
  const roundsPlayed = Object.values(runState.wings).reduce((sum, w) => sum + (w?.pushSaveCounter ?? 0), 0);
  const peakBankroll = Math.max(runState.bankroll, ...(runState.chipHistory ?? []));
  const wingUnlocked = (['spades', 'hearts', 'diamonds', 'clubs'] as const).map((wing) => ({
    wing,
    unlocked: runState.baseCards.filter((c) => c.targetWing === wing && c.isUnlocked).length,
  }));
  const nearMisses = Object.entries(runState.gameObjectives)
    .flatMap(([gameId, objs]) =>
      Object.values(objs)
        .filter((o) => !o.completed && o.target > 0 && o.current > 0)
        .map((o) => ({
          gameId,
          type: o.type,
          current: o.current,
          target: o.target,
          pct: Math.round((o.current / o.target) * 100),
        })),
    )
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 3);
  const bankrollDelta = runState.bankroll - STARTING_BANKROLL;
  const deltaSign = bankrollDelta > 0 ? '+' : bankrollDelta < 0 ? '-' : '';
  const deltaText = `${deltaSign}${Math.abs(bankrollDelta).toLocaleString('en-US')}`;

  const isVictory = runOutcomeStatus === 'victory';
  const isBust = runOutcomeStatus === 'bust';

  const title = isVictory
    ? 'Heist Victory — Vault Cleared'
    : isBust
      ? 'Heist Busted'
      : 'Deck Cleared Below Par';

  const subtitle = isVictory
    ? `All 52 cards unlocked and final bankroll finished above the ${STARTING_BANKROLL.toLocaleString('en-US')} starting stake.`
    : isBust
      ? runState.bankroll === 0
        ? 'Bankroll dropped to 0 before clearing the 52-card deck.'
        : 'Remaining bankroll is below the minimum playable wager across available tables.'
      : `All 52 cards unlocked, but final bankroll did not exceed the ${STARTING_BANKROLL.toLocaleString('en-US')} starting stake.`;

  const borderClass = isVictory
    ? 'border-emerald-500/80'
    : isBust
      ? 'border-rose-500/80'
      : 'border-amber-500/80';

  const iconContainerClass = isVictory
    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
    : isBust
      ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
      : 'bg-amber-500/15 border-amber-500/40 text-amber-300';

  const statusTagText = isVictory
    ? 'Victory · 52/52 Cleared Above Par'
    : isBust
      ? 'Bust · Out of Action'
      : 'Below Par · 52/52 Cleared Without Profit';

  const handleRestart = (e: React.FormEvent) => {
    e.preventDefault();
    onStartNewRun(parseOptionalSeed(seedInput));
    setSeedInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="heist-end-title"
    >
      <div
        className={`w-full max-w-lg rounded-2xl bg-[#161a20] border-2 ${borderClass} p-6 shadow-2xl space-y-5`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${iconContainerClass}`}
          >
            {isVictory ? (
              <Award size={24} />
            ) : isBust ? (
              <Skull size={24} />
            ) : (
              <AlertTriangle size={24} />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-300">{statusTagText}</div>
            <h2 id="heist-end-title" className="text-xl font-bold text-white mt-0.5">
              {title}
            </h2>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">{subtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-xl bg-[#121417] border border-[#2a2f37] p-3">
            <div className="text-[11px] text-slate-400">Final Bankroll</div>
            <div className="text-base font-bold text-white font-mono tabular-nums mt-0.5">
              {runState.bankroll.toLocaleString('en-US')}
            </div>
          </div>

          <div className="rounded-xl bg-[#121417] border border-[#2a2f37] p-3">
            <div className="text-[11px] text-slate-400">Net vs {STARTING_BANKROLL.toLocaleString('en-US')}</div>
            <div
              className={`text-base font-bold font-mono tabular-nums mt-0.5 ${
                bankrollDelta > 0
                  ? 'text-emerald-300'
                  : bankrollDelta < 0
                    ? 'text-rose-300'
                    : 'text-amber-300'
              }`}
            >
              {deltaText}
            </div>
          </div>

          <div className="rounded-xl bg-[#121417] border border-[#2a2f37] p-3 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-slate-400">Cards Unlocked</div>
            <div className="text-base font-bold text-amber-300 font-mono tabular-nums mt-0.5">
              {totalUnlockedCount}/52
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 border-t border-b border-[#2a2f37] py-2.5 font-mono tabular-nums">
          <span>Base: {unlockedBaseCount}/40</span>
          <span aria-hidden="true">·</span>
          <span>Vault: {unlockedVaultCount}/12</span>
          <span aria-hidden="true">·</span>
          <span>Perks: {runState.activePerks.length}</span>
          <span aria-hidden="true">·</span>
          <span>Curses: {runState.activeCurses.length}</span>
          <span aria-hidden="true">·</span>
          <span>Seed #{runState.seed}</span>
        </div>

        <div className="rounded-xl bg-[#121417] border border-[#2a2f37] p-3 space-y-2">
          <div className="text-[11px] font-black uppercase tracking-wider text-amber-200">Run Summary</div>
          <div className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
            <span className="text-slate-300">Rounds played: <span className="text-white font-bold">{roundsPlayed.toLocaleString('en-US')}</span></span>
            <span className="text-slate-300">Peak bankroll: <span className="text-white font-bold">{peakBankroll.toLocaleString('en-US')}</span></span>
            <span className="text-slate-300">Cards by Wing: <span className="text-white font-bold">{wingUnlocked.map((w) => `${w.wing} ${w.unlocked}/10`).join(' · ')}</span></span>
            <span className="text-slate-300">Push saves banked: <span className="text-white font-bold">{Object.values(runState.wings).reduce((sum, w) => sum + Math.floor((w?.lossCounter ?? 0) / PERK_VALUES.push_protection_interval), 0)}</span></span>
          </div>
          {nearMisses.length > 0 && (
            <div className="text-[11px] text-slate-300 space-y-0.5">
              <div className="font-bold text-slate-200">Closest objectives when the run ended:</div>
              {nearMisses.map((m) => (
                <div key={`${m.gameId}-${m.type}`} className="font-mono tabular-nums">
                  {GAME_REGISTRY[m.gameId]?.displayName ?? m.gameId} {m.type}: {m.current}/{m.target} ({m.pct}%)
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleRestart} className="space-y-3">
          <input
            type="text"
            value={seedInput}
            onChange={(e) => setSeedInput(e.target.value)}
            placeholder="Optional seed for next run (blank = random)"
            aria-label="Optional seed for new heist run"
            className="w-full rounded-xl bg-[#121417] border border-[#363c45] focus:border-amber-400 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none font-mono"
          />
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <RotateCcw size={14} /> New Heist Run
            </button>
            <button
              type="button"
              onClick={onExitToMenu}
              className="py-2.5 px-4 rounded-xl bg-[#1e2227] hover:bg-[#2a2f37] border border-[#363c45] text-slate-200 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <LogOut size={14} /> Exit to Menu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
