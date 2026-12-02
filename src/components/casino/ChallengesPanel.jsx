import { useState } from 'react';
import { Trophy, RotateCcw, X, Play, BarChart3, ChevronLeft, ChevronRight } from 'lucide-react';
import { getChallengeCategories, loadChallengeState, resetChallengeState } from '@/lib/casino/challenges';
import { accentOf } from './challengeAccents';
import ChallengeStats from './ChallengeStats';

const UNIT_LABEL = { hands: 'Hands', rounds: 'Rounds', rolls: 'Rolls', spins: 'Spins', tickets: 'Tickets' };

function formatUnits(units) {
  return `${units.toLocaleString()} units`;
}

function ChallengeRow({ item, bankroll, onPlay, onStats }) {
  const complete = item.done >= item.total;
  const accent = accentOf(item.accent);
  return (
    <div className={`w-full rounded-xl border ${accent.border} ${accent.bg} px-3 py-2 flex items-center gap-3`}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className={`text-xs font-black truncate ${accent.text}`}>{item.name}</span>
          {complete && (
            <span className="text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-400 text-black">Complete</span>
          )}
        </div>
        <p className={`text-[10px] leading-tight ${accent.sub}`}>{item.detail}</p>
        <div className="mt-1 h-1 w-full rounded-full bg-black/40 overflow-hidden">
          <div
            className={`h-full rounded-full ${complete ? 'bg-amber-400' : accent.bar}`}
            style={{ width: `${Math.round(item.pct * 100)}%` }}
          />
        </div>
        <div className={`mt-1 text-[9px] ${accent.sub}`}>Best: {item.best.text}</div>
      </div>
      <div className="w-24 shrink-0 text-right">
        <div className={`text-[11px] font-black ${accent.text}`}>{item.done}/{item.total}</div>
        <div className={`text-[9px] ${accent.sub}`}>{item.played} {UNIT_LABEL[item.unit] || ''}</div>
        <div className={`text-[9px] ${accent.sub}`}>
          Bank: {bankroll === null || bankroll === undefined ? formatUnits(item.bankrollUnits) : `${bankroll.toLocaleString()} units`}
        </div>
      </div>
      <div className="shrink-0 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => onPlay(item)}
          className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500 text-black text-[11px] font-black hover:bg-emerald-400 cursor-pointer"
        >
          <Play size={12} /> Play
        </button>
        <button
          type="button"
          onClick={() => onStats(item)}
          className="flex items-center justify-center gap-1 px-2.5 py-1 rounded-lg border border-white/20 text-[10px] font-bold text-white/80 hover:bg-white/10 cursor-pointer"
        >
          <BarChart3 size={11} /> Stats
        </button>
      </div>
    </div>
  );
}

function CategoryCard({ category, onOpen }) {
  const accent = accentOf(category.accent);
  const complete = category.total > 0 && category.complete >= category.total;
  return (
    <button
      type="button"
      onClick={() => onOpen(category.id)}
      className={`w-full text-left rounded-xl border ${accent.border} ${accent.bg} px-3 py-3 hover:brightness-125 transition cursor-pointer`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={`text-sm font-black ${accent.text}`}>{category.name}</span>
        <ChevronRight size={16} className={accent.text} />
      </div>
      <p className={`mt-1 text-[10px] leading-tight ${accent.sub}`}>{category.detail}</p>
      <div className="mt-2 flex items-center justify-between text-[10px] font-bold">
        <span className={accent.sub}>{category.total} challenge{category.total === 1 ? '' : 's'}</span>
        <span className={complete ? 'text-amber-300' : accent.sub}>{category.complete}/{category.total} complete</span>
      </div>
      <div className="mt-1 h-1 w-full rounded-full bg-black/40 overflow-hidden">
        <div
          className={`h-full rounded-full ${complete ? 'bg-amber-400' : accent.bar}`}
          style={{ width: `${category.total ? Math.round((category.complete / category.total) * 100) : 0}%` }}
        />
      </div>
    </button>
  );
}

export default function ChallengesPanel({ onClose, onPlay, onResetGame, onResetAll, challengeSessions = {} }) {
  const [version, setVersion] = useState(0);
  const [statsItem, setStatsItem] = useState(null);
  const [categoryId, setCategoryId] = useState(/** @type {string | null} */ (null));
  const categories = getChallengeCategories(loadChallengeState());
  const category = categories.find((c) => c.id === categoryId) || null;
  const groups = category ? category.groups : [];

  if (statsItem) {
    return (
      <ChallengeStats
        item={statsItem}
        bankroll={challengeSessions[statsItem.id]}
        onResetGame={onResetGame}
        onClose={() => {
          setStatsItem(null);
          setVersion((v) => v + 1);
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md" key={version}>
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
          Challenges only track when played from their own isolated bankroll. Everything is counted in units and bets run 1-5 units.
          If the challenge bankroll reaches zero the run is over.
        </p>
        {category ? (
          <button
            type="button"
            onClick={() => setCategoryId(null)}
            className="flex items-center gap-1 text-[11px] font-bold text-white/70 hover:text-white cursor-pointer"
          >
            <ChevronLeft size={14} /> All categories
          </button>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {categories.map((cat) => (
              <CategoryCard key={cat.id} category={cat} onOpen={setCategoryId} />
            ))}
          </div>
        )}
        {category && (
          <div className="flex items-center gap-2">
            <span className={`text-sm font-black uppercase tracking-wider ${accentOf(category.accent).text}`}>{category.name}</span>
            <span className="text-[10px] text-white/50">{category.complete}/{category.total} complete</span>
          </div>
        )}
        {groups.map((group) => {
          const accent = accentOf(group.items[0]?.accent);
          return (
            <div key={group.game} className="space-y-1.5">
              <span className={`text-[11px] font-black uppercase tracking-wider block ${accent.text}`}>{group.game}</span>
              {group.items.map((item) => (
                <ChallengeRow
                  key={item.id}
                  item={item}
                  bankroll={challengeSessions[item.id]}
                  onPlay={onPlay}
                  onStats={setStatsItem}
                />
              ))}
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => {
            resetChallengeState();
            onResetAll?.();
            setVersion((v) => v + 1);
          }}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-red-500/60 text-red-300 text-xs font-bold hover:bg-red-500/10 cursor-pointer"
        >
          <RotateCcw size={14} /> Reset Challenge Progress
        </button>
      </div>
    </div>
  );
}
