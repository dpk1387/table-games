import React, { useState } from 'react';
import { CalendarDays, Lock, Play, RotateCcw, Spade } from 'lucide-react';
import { STARTING_BANKROLL, getDailyHeistLabel, getDailyHeistMode, getDailyHeistSeed } from '../config';
import { heistModeLabel, type HeistRunState, type HouseRulesMode } from '../types';
import type { HeistRunOutcomeStatus } from '../useHeistRun';

export interface HeistModeLauncherProps {
  runState: HeistRunState | null;
  unlockedBaseCount: number;
  totalUnlockedCount: number;
  runOutcomeStatus: HeistRunOutcomeStatus;
  onStartNewRun: (seed?: number, houseRulesMode?: HouseRulesMode) => void;
  onResumeRun: () => void;
  onAbandonRun?: () => void;
}

const HEIST_MODE_OPTIONS: { id: HouseRulesMode; label: string; hint: string }[] = [
  { id: 'advantage', label: 'Advantage', hint: 'Player-edge rules. Objectives count the same — wins come easier.' },
  { id: 'fair', label: 'Fair', hint: 'Standard casino rules. The classic Heist run.' },
  { id: 'unfair', label: 'Unfair', hint: 'Worse payouts and harsher rules. Objectives count the same.' },
  { id: 'rigged', label: 'Rigged', hint: 'Extreme house edge. For runs that hate you back.' },
];


function parseOptionalSeed(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  if (Number.isFinite(parsed)) {
    return Math.trunc(parsed);
  }
  // Deterministically hash non-numeric seed strings to a 32-bit integer
  let hash = 2166136261;
  for (let i = 0; i < trimmed.length; i += 1) {
    hash ^= trimmed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export default function HeistModeLauncher({
  runState,
  unlockedBaseCount,
  totalUnlockedCount,
  runOutcomeStatus,
  onStartNewRun,
  onResumeRun,
  onAbandonRun,
}: HeistModeLauncherProps) {
  const [seedInput, setSeedInput] = useState('');
  const [houseRulesMode, setHouseRulesMode] = useState<HouseRulesMode>('fair');
  const [showNewRunForm, setShowNewRunForm] = useState(false);
  const [confirmAbandon, setConfirmAbandon] = useState(false);

  const hasSavedRun = runState !== null;
  const progressLabel = runState?.vault.isOpen
    ? `${totalUnlockedCount}/52 Total Cards`
    : `${unlockedBaseCount}/40 Base Cards`;

  const handleLaunchNew = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsedSeed = parseOptionalSeed(seedInput);
    onStartNewRun(parsedSeed, houseRulesMode);
    setShowNewRunForm(false);
    setConfirmAbandon(false);
    setSeedInput('');
  };

  return (
    <div className="rounded-2xl bg-gradient-to-br from-[#231e14] via-[#191610] to-[#12100c] border-2 border-amber-500/60 hover:border-amber-400/80 p-4 flex flex-col justify-between gap-3 shadow-xl transition-colors">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-300 shrink-0 shadow">
            {hasSavedRun && runState.vault.isOpen ? <Lock size={20} /> : <Spade size={20} />}
          </div>
          <span className="text-[11px] font-medium text-amber-200/80 whitespace-nowrap shrink-0 tabular-nums">
            52-Card Run · {STARTING_BANKROLL.toLocaleString('en-US')} Start
          </span>
        </div>

        <div>
          <h2 className="text-base font-bold text-white">House Deck Heist</h2>
          <p className="text-xs text-amber-100/75 mt-0.5 leading-relaxed">
            Clear 40 suit cards across 4 Wings, survive Perks &amp; Curses, then crack the 12-card Vault ahead of par.
          </p>
        </div>

        {hasSavedRun && (
          <div className="rounded-xl bg-black/35 border border-amber-500/30 px-3 py-2.5 space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-amber-200/80 font-medium">Saved Run · Seed #{runState.seed} · {heistModeLabel(runState.houseRulesMode)} Rules</span>
              <span className="text-white font-bold font-mono tabular-nums">
                {runState.bankroll.toLocaleString('en-US')}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300 font-mono tabular-nums">
              <span>{progressLabel}</span>
              <span className="text-amber-300">
                {runState.vault.isOpen
                  ? `Vault Wave ${runState.vault.activeWave ?? 'Q'}`
                  : runOutcomeStatus === 'bust'
                    ? 'Busted'
                    : 'Base Wings'}
              </span>
            </div>
          </div>
        )}
      </div>

      {hasSavedRun && !showNewRunForm ? (
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={onResumeRun}
            className="w-full py-2 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <Play size={14} />
            {runOutcomeStatus === 'in_progress' ? 'Resume Run' : 'Open Run Summary'}
          </button>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowNewRunForm(true)}
              className="flex-1 py-1.5 px-3 rounded-lg bg-[#1e2227] hover:bg-[#2a2f37] border border-[#363c45] text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <RotateCcw size={12} /> New Run
            </button>

            {onAbandonRun && (
              confirmAbandon ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onAbandonRun();
                      setConfirmAbandon(false);
                    }}
                    className="py-1.5 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAbandon(false)}
                    className="py-1.5 px-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmAbandon(true)}
                  className="py-1.5 px-3 rounded-lg bg-transparent hover:bg-rose-950/60 border border-rose-500/30 text-rose-300 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap"
                >
                  Clear Run
                </button>
              )
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={handleLaunchNew} className="space-y-2 pt-1">
          <div>
            <span className="text-[11px] font-semibold text-amber-200/80">House Rules (locked for the whole run)</span>
            <div className="grid grid-cols-4 gap-1 mt-1" role="radiogroup" aria-label="House rules mode">
              {HEIST_MODE_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={houseRulesMode === option.id}
                  onClick={() => setHouseRulesMode(option.id)}
                  className={`px-1 py-1.5 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                    houseRulesMode === option.id
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-[#1e2227] text-slate-300 border-[#2a2f37] hover:border-slate-500'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-snug">
              {HEIST_MODE_OPTIONS.find((o) => o.id === houseRulesMode)?.hint}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={seedInput}
              onChange={(e) => setSeedInput(e.target.value)}
              placeholder="Optional seed (blank = random)"
              aria-label="Optional run seed"
              className="flex-1 min-w-0 rounded-lg bg-[#121417] border border-[#363c45] focus:border-amber-400 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none font-mono"
            />
          </div>
          <button
            type="button"
            onClick={() => { onStartNewRun(getDailyHeistSeed(), getDailyHeistMode()); setShowNewRunForm(false); setConfirmAbandon(false); }}
            className="w-full py-2 px-4 rounded-xl bg-[#1e2a23] hover:bg-[#26362c] border border-emerald-500/50 text-emerald-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            title={`Same deck and ${getDailyHeistMode()} rules for everyone today — seed #${getDailyHeistSeed()}`}
          >
            <CalendarDays size={14} /> Play Today's Daily Run · {getDailyHeistLabel()} · {getDailyHeistMode().charAt(0).toUpperCase() + getDailyHeistMode().slice(1)}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 py-2 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <Play size={14} /> Start New Run
            </button>
            {hasSavedRun && showNewRunForm && (
              <button
                type="button"
                onClick={() => setShowNewRunForm(false)}
                className="py-2 px-3 rounded-xl bg-[#1e2227] hover:bg-[#2a2f37] border border-[#363c45] text-slate-300 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
