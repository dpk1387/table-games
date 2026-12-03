import { useRef, useState } from 'react';
import { RotateCcw, X, History } from 'lucide-react';
import {
  clearChallengeProgressById,
  getChallengeById,
  loadChallengeState,
  saveChallengeState,
} from '@/lib/casino/challenges';
import { accentOf } from './challengeAccents';

const UNIT_LABEL = {
  hands: 'Hands Played',
  rounds: 'Rounds Played',
  rolls: 'Rolls Played',
  spins: 'Spins Played',
  tickets: 'Tickets Played',
};

const UNIT_SINGULAR = {
  hands: 'Hand',
  rounds: 'Round',
  rolls: 'Roll',
  spins: 'Spin',
  tickets: 'Ticket',
};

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
  highcardflush: 'High Card Flush',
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

export default function ChallengeStats({ item, bankroll, onResetGame, onClose }) {
  const [state, setState] = useState(() => loadChallengeState());
  const [confirmReset, setConfirmReset] = useState(false);
  const resetLock = useRef(false);
  const refreshed = getChallengeById(state, item.id);
  const current = refreshed || { ...item };
  const accent = accentOf(current.accent);
  const pctLabel = `${(current.pct * 100).toFixed(1)}%`;
  const started = current.startedAt ? new Date(current.startedAt).toLocaleDateString() : 'Not started';
  const live = typeof bankroll === 'number' && bankroll > 0;
  const unitSing = UNIT_SINGULAR[current.unit] || 'Play';
  const isUthMatrix = current.id === 'uth-starters';
  const isWarCards = current.id === 'war-cards';
  const history = Array.isArray(current.history) ? current.history : [];

  const hasProgress = (current.done || 0) > 0;
  const requestReset = () => {
    if (resetLock.current) return;
    if (hasProgress) {
      setConfirmReset(true);
      return;
    }
    doReset();
  };
  const doReset = () => {
    if (resetLock.current) return;
    resetLock.current = true;
    setConfirmReset(false);
    const next = clearChallengeProgressById(state, current.id);
    saveChallengeState(next);
    setState(next);
    onResetGame?.(current.gameKey, current.id);
    setTimeout(() => {
      resetLock.current = false;
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border-2 border-white/15 bg-[#0b1418] p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-sm font-black ${accent.text}`}>{GAME_NAMES[current.gameKey] || current.gameKey}</span>
              <span className={`text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded ${live ? 'bg-emerald-500 text-black' : 'bg-white/10 text-white/60'}`}>
                {live ? 'Active' : 'Idle'}
              </span>
              <span className="text-[10px] text-white/50">Started {started}</span>
            </div>
            <h2 className="text-lg font-black text-white mt-1">{current.name}</h2>
            <p className="text-[11px] text-white/60 leading-snug">{current.detail}</p>
          </div>
          <div className="shrink-0 flex items-center gap-2">
            {confirmReset ? (
              <span className="hidden sm:flex items-center gap-1">
                <span className="text-[10px] font-bold text-red-200">Erase {current.done} completed?</span>
                <button
                  type="button"
                  onClick={doReset}
                  className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-[10px] font-black hover:bg-red-500 cursor-pointer"
                >
                  Yes, reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 rounded-lg border border-white/20 text-white/70 text-[10px] font-bold hover:bg-white/10 cursor-pointer"
                >
                  Cancel
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={requestReset}
                className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-500/60 text-red-300 text-[10px] font-bold hover:bg-red-500/10 cursor-pointer"
              >
                <RotateCcw size={12} /> Reset Progress
              </button>
            )}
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
          <StatCard label={UNIT_LABEL[current.unit] || 'Played'} value={current.played} />
          <StatCard
            label="Best result"
            value={current.best.won ? `${current.best.value} ${current.unit}` : current.best.text}
            hint={current.best.won ? 'Fastest completed run' : 'Best busted run'}
            className={current.best.won ? 'text-amber-300' : 'text-white/80'}
          />
          <StatCard
            label="Remaining"
            value={Math.max(0, current.total - current.done)}
            hint={`Bankroll ${(typeof bankroll === 'number' ? bankroll : current.bankrollUnits).toLocaleString()} units`}
            className="text-amber-300"
          />
        </div>

        <div className="h-2 w-full rounded-full bg-black/50 overflow-hidden">
          <div className={`h-full rounded-full ${accent.bar}`} style={{ width: `${Math.round(current.pct * 100)}%` }} />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] font-black uppercase tracking-wider text-white/70">
              {isUthMatrix ? 'Starting Hand Matrix (13 × 13)' : 'Progress Detail'}
            </span>
            <span className="text-[10px] text-white/50">
              {current.keys?.filter((k) => k.count >= k.target).length || 0} / {current.keys?.length || 0} cleared
            </span>
          </div>

          {isUthMatrix ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-3 text-[10px] text-white/55 flex-wrap">
                <span>Diagonal: Pairs (AA–22)</span>
                <span>Upper-right: Suited (s)</span>
                <span>Lower-left: Offsuit (o)</span>
              </div>
              <div className="overflow-x-auto pb-1">
                <div className="grid grid-cols-[repeat(13,minmax(0,1fr))] gap-1 min-w-[660px]">
                  {(current.keys || []).map((k, idx) => {
                    const row = Math.floor(idx / 13);
                    const col = idx % 13;
                    const isPair = row === col;
                    const isSuited = col > row;
                    const done = k.count >= k.target;
                    const idleTone = isPair
                      ? 'bg-amber-500/10 border-amber-400/30 text-amber-200/70'
                      : isSuited
                        ? 'bg-sky-500/5 border-white/10 text-white/50'
                        : 'bg-white/[0.03] border-white/10 text-white/40';
                    const numText = k.completedAt != null ? `#${k.completedAt}` : 'Recorded';

                    return (
                      <div
                        key={k.key}
                        className={`rounded px-0.5 py-1 text-center border ${
                          done
                            ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100 shadow-[inset_0_0_8px_rgba(16,185,129,0.25)]'
                            : idleTone
                        }`}
                        title={done ? `${k.label}: Won (${unitSing} ${numText})` : `${k.label}: Not won yet`}
                      >
                        <div className="text-[10px] font-black leading-tight truncate">{k.label}</div>
                        <div className={`text-[8px] leading-tight mt-0.5 ${done ? 'text-amber-300 font-bold' : 'opacity-50'}`}>
                          {done ? numText : '—'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div
              className={`grid gap-1.5 ${
                current.keys?.length <= 6
                  ? 'grid-cols-2 sm:grid-cols-3'
                  : isWarCards
                    ? 'grid-cols-4 sm:grid-cols-8'
                    : 'grid-cols-4 sm:grid-cols-6'
              }`}
            >
              {(current.keys || []).map((k) => {
                const done = k.count >= k.target;
                const doneLabel = k.completedAt != null ? `${unitSing} #${k.completedAt}` : 'Recorded';
                const isRedSuit = (isWarCards || current.gameKey === 'highcardflush') && (k.label.includes('♥') || k.label.includes('♦'));
                return (
                  <div
                    key={k.key}
                    className={`rounded-md px-1.5 py-1.5 text-center border ${done ? `${accent.chip} ${accent.border}` : 'bg-white/5 border-white/10 text-white/45'}`}
                    title={k.target > 1 ? `${k.label}: ${k.count}/${k.target}` : done ? `${k.label}: ${doneLabel}` : `${k.label}: Remaining`}
                  >
                    <div className={`text-[10px] font-bold truncate ${isRedSuit && done ? 'text-rose-300' : ''}`}>{k.label}</div>
                    <div className="text-[9px] opacity-85 truncate">
                      {k.target > 1 ? `${k.count}/${k.target}` : done ? doneLabel : '—'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* PREVIOUS RUNS HISTORY */}
        <div className="space-y-2 pt-2 border-t border-white/10">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-white/70 flex items-center gap-1.5">
              <History size={13} className="text-amber-300" /> Previous Runs
            </span>
            <span className="text-[10px] text-white/50">{history.length} recorded</span>
          </div>
          {history.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-[11px] text-white/45 text-center">
              No completed or busted runs yet.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {history.map((run) => {
                const net = (run.endBankroll ?? 0) - (run.startBankroll ?? 0);
                const when = run.at ? new Date(run.at).toLocaleDateString() : '—';
                return (
                  <div
                    key={run.id || `${run.at}_${run.plays}`}
                    className={`rounded-xl border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] ${
                      run.won
                        ? 'border-emerald-500/40 bg-emerald-950/25'
                        : 'border-rose-500/30 bg-rose-950/20'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded ${
                          run.won ? 'bg-emerald-500 text-black' : 'bg-rose-500/80 text-white'
                        }`}
                      >
                        {run.won ? 'Won' : 'Busted'}
                      </span>
                      <span className="font-bold text-white">
                        {run.progress}/{run.total}
                      </span>
                      <span className="text-white/60 font-mono">
                        {run.plays} {run.unit || current.unit}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-[10px] text-white/75 flex-wrap">
                      <span>
                        Bank: {run.startBankroll} →{' '}
                        <span className={run.won ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                          {run.endBankroll}
                        </span>
                      </span>
                      <span className={net >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                        ({net >= 0 ? `+${net}` : net})
                      </span>
                      <span className="text-amber-300/80">Peak {run.peakBankroll}</span>
                      <span className="text-white/45 font-sans">{when}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {confirmReset ? (
          <div className="sm:hidden grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={doReset}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-red-600 text-white text-xs font-black cursor-pointer"
            >
              Yes, reset ({current.done} done)
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-white/20 text-white/70 text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={requestReset}
            className="sm:hidden w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-red-500/60 text-red-300 text-xs font-bold hover:bg-red-500/10 cursor-pointer"
          >
            <RotateCcw size={14} /> Reset Progress
          </button>
        )}
      </div>
    </div>
  );
}
