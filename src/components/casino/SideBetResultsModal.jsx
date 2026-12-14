import React from 'react';

// Shown once after a hand settles so each side wager and its outcome is visible.
export default function SideBetResultsModal({ rows, net = 0, money, onClose }) {
  if (!rows || rows.length === 0) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-2xl border-2 border-amber-500/60 bg-gradient-to-b from-[#1b1712] to-[#0d0b08] p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 border-b border-amber-500/30 pb-2">
          <span className="text-[11px] font-black uppercase tracking-widest text-amber-300">Side Bet Results</span>
          <span
            className={`font-mono text-sm font-black ${net > 0 ? 'text-emerald-400' : net < 0 ? 'text-rose-400' : 'text-slate-300'}`}
          >
            {net > 0 ? `+${money(net)}` : net < 0 ? `-${money(-net)}` : 'Even'}
          </span>
        </div>
        <div className="mt-2 space-y-1.5">
          {rows.map((row) => {
            const rowNet = row.net || 0;
            return (
              <div key={row.key} className="flex items-center justify-between gap-3 text-xs font-mono">
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-bold text-slate-200">{row.label}</span>
                  <span className="text-[10px] text-slate-400">
                    {row.bet > 0 ? `Bet ${money(row.bet)}` : 'No wager'}
                    {row.note ? ` · ${row.note}` : ''}
                  </span>
                </div>
                <span
                  className={`shrink-0 font-black tabular-nums ${
                    rowNet > 0 ? 'text-emerald-400' : rowNet < 0 ? 'text-rose-400' : 'text-slate-400'
                  }`}
                >
                  {rowNet > 0 ? `+${money(rowNet)}` : rowNet < 0 ? `-${money(-rowNet)}` : 'Even'}
                </span>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full cursor-pointer rounded-xl bg-amber-400 py-2 text-xs font-black text-black transition-all hover:brightness-110 active:scale-95"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
