import React, { useState } from 'react';
import { Trophy, Home } from 'lucide-react';
import { GAME_KEYS, formatBankroll } from '@/lib/casinoSessionStore';
import { GAME_DISPLAY_NAMES, summarizeGameStats } from '@/lib/casino/tiers';
import ChipsHistoryChart from '@/components/casino/ChipsHistoryChart';
import GameProfitChart from '@/components/casino/GameProfitChart';

function formatSigned(val) {
  return val > 0 ? `+${formatBankroll(val)}` : val < 0 ? `-${formatBankroll(Math.abs(val))}` : formatBankroll(0);
}

export default function CompletedChallengeModal({ stats, onGoHome }) {
  const [page, setPage] = useState(1);
  if (!stats) return null;

  const summary = summarizeGameStats(stats.gameStats);
  const startBal = stats.initialBankroll || 0;
  const endBal = Math.max(0, stats.bankroll ?? 0);
  const net = endBal - startBal;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/90 backdrop-blur-md animate-fade-in">
      <div className="bg-[#081a10] border-2 border-amber-400/90 rounded-3xl w-full max-w-xl max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl text-center space-y-4 relative">
        <div className="w-14 h-14 rounded-full bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-amber-300 mx-auto shadow-lg">
          <Trophy size={30} />
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-black text-amber-300">
            Challenge Complete!
          </h2>
          <p className="text-xs text-emerald-200/80 mt-1">
            You completed <span className="font-bold text-white">{stats.challengeName || stats.name}</span>. Your run has been recorded.
          </p>
        </div>

        <div className="bg-[#041009] p-3 rounded-2xl border border-emerald-800/70 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-left font-mono text-xs">
          <div>
            <span className="text-[10px] text-slate-400 uppercase block font-sans">Completed In</span>
            <span className="font-bold text-amber-300">{stats.plays ?? stats.roundsPlayed} {stats.unit || 'rounds'}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase block font-sans">Final Bankroll</span>
            <span className="font-bold text-emerald-400">{endBal.toLocaleString()} units</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase block font-sans">Net Result</span>
            <span className={`font-bold ${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {net >= 0 ? `+${net.toLocaleString()}` : net.toLocaleString()} units
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase block font-sans">Peak Bankroll</span>
            <span className="font-bold text-emerald-400">{(stats.peakBankroll ?? endBal).toLocaleString()} units</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase block font-sans">Biggest Win</span>
            <span className="font-bold text-emerald-400">+{formatBankroll(stats.biggestWin || 0)}</span>
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase block font-sans">Biggest Loss</span>
            <span className="font-bold text-rose-400">-{formatBankroll(stats.biggestLoss || 0)}</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-1.5 rounded-xl bg-[#041009] p-1 border border-emerald-800/70">
          {[
            { id: 1, label: 'Summary' },
            { id: 2, label: 'Games' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPage(tab.id)}
              className={`flex-1 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider cursor-pointer transition-colors ${
                page === tab.id ? 'bg-amber-500 text-black shadow' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {page === 1 ? (
          <ChipsHistoryChart
            history={stats.chipHistory}
            initialBankroll={startBal || 1}
            currentBankroll={endBal}
            roundsPlayed={stats.roundsPlayed || 0}
            compact
            theme="slate"
          />
        ) : (
          <>
            <GameProfitChart gameHistory={stats.gameHistory} gameStats={stats.gameStats} theme="slate" compact />
            <div className="bg-[#041009] p-3 rounded-2xl border border-emerald-800/70 text-left space-y-1.5">
              <div className="text-[10px] font-black text-emerald-300 uppercase tracking-wider">Per-Game Breakdown</div>
              <div className="grid grid-cols-5 text-[10px] font-bold text-slate-400 border-b border-emerald-900/50 pb-1">
                <span>Game</span>
                <span className="text-center">Rnds</span>
                <span className="text-right">Main</span>
                <span className="text-right">Side</span>
                <span className="text-right">Total</span>
              </div>
              <div className="space-y-1 text-[10px] font-mono">
                {GAME_KEYS.filter((gk) => summary.byGame[gk].rounds > 0).map((gk) => {
                  const gs = summary.byGame[gk];
                  return (
                    <div key={gk} className="grid grid-cols-5 items-center">
                      <span className="text-slate-200 font-sans font-bold truncate">{GAME_DISPLAY_NAMES[gk]}</span>
                      <span className="text-center text-amber-300">{gs.rounds}</span>
                      <span className={`text-right ${gs.mainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatSigned(gs.mainNet)}
                      </span>
                      <span className={`text-right ${gs.sideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatSigned(gs.sideNet)}
                      </span>
                      <span className={`text-right font-bold ${gs.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatSigned(gs.totalNet)}
                      </span>
                    </div>
                  );
                })}
                <div className="grid grid-cols-5 items-center border-t border-emerald-900/60 pt-1 font-black">
                  <span className="text-amber-300 font-sans">TOTAL</span>
                  <span className="text-center text-amber-300">{summary.totalRounds}</span>
                  <span className={`text-right ${summary.totalMainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatSigned(summary.totalMainNet)}
                  </span>
                  <span className={`text-right ${summary.totalSideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatSigned(summary.totalSideNet)}
                  </span>
                  <span className={`text-right ${summary.totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {formatSigned(summary.totalNet)}
                  </span>
                </div>
              </div>
            </div>
          </>
        )}

        <div className="pt-1">
          <button
            type="button"
            onClick={onGoHome}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-black font-black text-sm shadow cursor-pointer transition-transform active:scale-95 flex items-center justify-center gap-1.5"
          >
            <Home size={16} /> Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}
