import { useState } from 'react';
import { X, Trophy, RotateCcw } from 'lucide-react';
import { getChallengeGroups, loadChallengeState, resetChallengeState } from '@/lib/casino/challenges';

const UNIT_LABEL = { hands: 'Hands', rolls: 'Rolls', spins: 'Spins', tickets: 'Tickets' };

function ChallengeRow({ item }) {
  const complete = item.done >= item.total;
  return (
    <div
      className={`w-full rounded-xl border px-3 py-2 flex items-center gap-3 ${
        complete ? 'border-amber-400/70 bg-amber-950/30' : 'border-emerald-800/70 bg-[#0a1c11]'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black text-amber-300 truncate">{item.name}</span>
          {complete && <span className="text-[9px] font-black uppercase text-amber-300/90 shrink-0">Complete</span>}
        </div>
        <div className="text-[10px] text-emerald-200/70 truncate" title={item.detail}>{item.detail}</div>
        <div className="mt-1 h-1.5 w-full rounded-full bg-emerald-950 overflow-hidden">
          <div
            className={`h-full rounded-full ${complete ? 'bg-amber-400' : 'bg-emerald-500'}`}
            style={{ width: `${Math.round(item.pct * 100)}%` }}
          />
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className={`font-mono text-xs font-black ${complete ? 'text-amber-300' : 'text-emerald-200'}`}>
          {item.done}/{item.total}
        </div>
        <div className="text-[10px] text-emerald-300/70 font-mono">
          {item.played.toLocaleString()} {UNIT_LABEL[item.unit] || item.unit}
        </div>
      </div>
    </div>
  );
}

export default function ChallengesPanel({ onClose }) {
  const [state, setState] = useState(() => loadChallengeState());
  const groups = getChallengeGroups(state);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#0c2214] border-2 border-emerald-500/80 rounded-3xl w-full max-w-2xl p-6 shadow-2xl space-y-4 relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-2 text-amber-300 font-black text-lg border-b border-emerald-800 pb-2 pr-10">
          <Trophy size={20} className="text-emerald-400" />
          <span>Challenges</span>
        </div>

        {groups.map((group) => (
          <div key={group.game} className="space-y-1.5">
            <div className="text-[10px] font-black uppercase tracking-wider text-emerald-400">{group.game}</div>
            {group.items.map((item) => (
              <ChallengeRow key={item.id} item={item} />
            ))}
          </div>
        ))}

        <button
          type="button"
          onClick={() => setState(resetChallengeState())}
          className="w-full py-2 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCcw size={13} /> Reset Challenge Progress
        </button>
      </div>
    </div>
  );
}
