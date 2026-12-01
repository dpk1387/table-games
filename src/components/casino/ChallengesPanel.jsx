import { Trophy, RotateCcw, X, Play } from 'lucide-react';
import { CHALLENGE_UNIT, getChallengeGroups, loadChallengeState, resetChallengeState } from '@/lib/casino/challenges';

const UNIT_LABEL = { hands: 'Hands', rolls: 'Rolls', spins: 'Spins', tickets: 'Tickets' };

function formatUnits(units) {
  return (units * CHALLENGE_UNIT).toLocaleString();
}

function ChallengeRow({ item, bankroll, onPlay }) {
  const complete = item.done >= item.total;
  return (
    <div className="w-full rounded-xl border border-emerald-700/70 bg-[#081a0e] px-3 py-2 flex items-center gap-3">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black text-emerald-100 truncate">{item.name}</span>
          {complete && (
            <span className="text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-400 text-black">Complete</span>
          )}
        </div>
        <p className="text-[10px] text-emerald-300/70 leading-tight">{item.detail}</p>
        <div className="mt-1 h-1 w-full rounded-full bg-emerald-950 overflow-hidden">
          <div
            className={`h-full rounded-full ${complete ? 'bg-amber-400' : 'bg-emerald-500'}`}
            style={{ width: `${Math.round(item.pct * 100)}%` }}
          />
        </div>
      </div>
      <div className="w-24 shrink-0 text-right">
        <div className="text-[11px] font-black text-emerald-200">{item.done}/{item.total}</div>
        <div className="text-[9px] text-emerald-400/70">{item.played} {UNIT_LABEL[item.unit] || ''}</div>
        <div className="text-[9px] text-emerald-300/60">
          Bank: {bankroll === null || bankroll === undefined ? formatUnits(item.bankrollUnits) : bankroll.toLocaleString()}
        </div>
      </div>
      <button
        type="button"
        onClick={() => onPlay(item)}
        className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500 text-black text-[11px] font-black hover:bg-emerald-400 cursor-pointer"
      >
        <Play size={12} /> Play
      </button>
    </div>
  );
}

export default function ChallengesPanel({ onClose, onPlay, challengeSessions = {} }) {
  const groups = getChallengeGroups(loadChallengeState());
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
      <div className="bg-[#0c2214] border-2 border-emerald-500/80 rounded-3xl w-full max-w-3xl p-5 shadow-2xl relative max-h-[88vh] overflow-y-auto space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2 text-amber-300 font-black text-xl">
            <Trophy size={22} className="text-amber-400" />
            <span>Challenges</span>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer" title="Close">
            <X size={18} />
          </button>
        </div>
        <p className="text-[11px] text-emerald-300/80">
          Challenges only track when played from their own isolated bankroll. Bets run 1-5 units, where 1 unit = {CHALLENGE_UNIT.toLocaleString()} chips.
          If the challenge bankroll reaches zero the run is over.
        </p>
        {groups.map((group) => (
          <div key={group.game} className="space-y-1.5">
            <span className="text-[11px] font-black text-emerald-400 uppercase tracking-wider block">{group.game}</span>
            {group.items.map((item) => (
              <ChallengeRow
                key={item.id}
                item={item}
                bankroll={challengeSessions[item.id]}
                onPlay={onPlay}
              />
            ))}
          </div>
        ))}
        <button
          type="button"
          onClick={() => {
            resetChallengeState();
            onClose();
          }}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-red-500/60 text-red-300 text-xs font-bold hover:bg-red-500/10 cursor-pointer"
        >
          <RotateCcw size={14} /> Reset Challenge Progress
        </button>
      </div>
    </div>
  );
}
