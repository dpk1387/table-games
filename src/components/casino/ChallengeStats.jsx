import { useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import {
  CHALLENGE_UNIT,
  clearChallengeGameProgress,
  loadChallengeState,
  saveChallengeState,
} from '@/lib/casino/challenges';
import { accentOf } from './challengeAccents';

const UNIT_LABEL = { hands: 'Hands Played', rounds: 'Rounds Played', rolls: 'Rolls Played', spins: 'Spins Played', tickets: 'Tickets Played' };

const GAME_NAMES = {
  blackjack: 'Blackjack',
  freebet: 'Free Bet Blackjack',
  spanish21: 'Spanish 21',
  blackjackswitch: 'Blackjack Switch',
  doubledownmadness: 'Double Down Madness',
  roulette: 'Roulette',
  baccarat: 'Baccarat',
  sicbo: 'Sic Bo',
  keno: 'Keno',
  casinowar: 'Casino War',
  videopoker: 'Video Poker',
  ultimateth: "Ultimate Texas Hold'em",
  craps: 'Craps',
};

function StatCard({ label, value, hint, className = '' }) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2">
      <div className="text-[9px] font-bold uppercase tracking-wide text-white/50">{label}</div>
      <div className={`text-lg font-black leading-tight ${className || 'text-white'}`}>{value}</div>
      {hint ? <div className="text-[9px] text-white/50">{hint}</div> : null}
    </div>
  );
}

export default function ChallengeStats({ item, bankroll, onClose }) {
  const [state, setState] = useState(() => loadChallengeState());
  const current = { ...item };
  const accent = accentOf(item.accent);
  const pctLabel = `${(current.pct * 100).toFixed(1)}%`;
  const started = current.startedAt ? new Date(current.startedAt).toLocaleDateString() : 'Not started';
  const live = typeof bankroll === 'number' && bankroll > 0;

  const resetProgress = () => {
    const next = clearChallengeGameProgress(state, item.gameKey);
    saveChallengeState(next);
    setState(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border-2 border-white/15 bg-[#0b1418] p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-sm font-black ${accent.text}`}>{GAME_NAMES[item.gameKey] || item.gameKey}</span>
              <span className={`text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded ${live ? 'bg-emerald-500 text-black' : 'bg-white/10 text-white/60'}`}>
                {live ? 'Active' : 'Idle'}
              </span>
              <span className="text-[10px] text-white/50">Started {started}</span>
            </div>
            <h2 className="text-lg font-black text-white mt-1">{item.name}</h2>
            <p className="text-[11px] text-white/60 leading-snug">{item.detail}</p>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              onClick={resetProgress}
              className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-500/60 text-red-300 text-[10px] font-bold hover:bg-red-500/10 cursor-pointer"
            >
              <RotateCcw size={12} /> Reset Progress
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              title="Close"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <StatCard label="Finished" value={`${current.done} / ${current.total}`} hint={`${pctLabel} of the challenge`} className={accent.text} />
          <StatCard label={UNIT_LABEL[item.unit] || 'Played'} value={current.played} />
          <StatCard label="Best result" value={item.best.won ? `${item.best.value} ${item.unit}` : current.best.text} hint={item.best.won ? 'Fastest completed run' : 'Best busted run'} className={item.best.won ? 'text-amber-300' : 'text-white/80'} />
          <StatCard label="Remaining" value={Math.max(0, current.total - current.done)} hint={`Bankroll ${(typeof bankroll === 'number' ? bankroll : item.bankrollUnits * CHALLENGE_UNIT).toLocaleString()}`} className="text-amber-300" />
        </div>

        <div className="h-2 w-full rounded-full bg-black/50 overflow-hidden">
          <div className={`h-full rounded-full ${accent.bar}`} style={{ width: `${Math.round(current.pct * 100)}%` }} />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-white/70">Progress Detail</span>
            <span className="text-[10px] text-white/50">{current.keys?.filter((k) => k.count >= k.target).length || 0} / {current.keys?.length || 0} cleared</span>
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-8 gap-1">
            {(current.keys || []).map((k) => {
              const done = k.count >= k.target;
              return (
                <div
                  key={k.key}
                  className={`rounded-md px-1 py-1.5 text-center border ${done ? `${accent.chip} ${accent.border}` : 'bg-white/5 border-white/10 text-white/45'}`}
                  title={`${k.label}: ${k.count}/${k.target}`}
                >
                  <div className="text-[10px] font-bold truncate">{k.label}</div>
                  <div className="text-[9px] opacity-80">{k.target > 1 ? `${k.count}/${k.target}` : done ? '✓' : '—'}</div>
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={resetProgress}
          className="sm:hidden w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-red-500/60 text-red-300 text-xs font-bold hover:bg-red-500/10 cursor-pointer"
        >
          <RotateCcw size={14} /> Reset Progress
        </button>
      </div>
    </div>
  );
}
