import React, { useState } from 'react';
import { X, Trash2, Calendar, Sparkles, TrendingUp, TrendingDown, Users, BarChart3 } from 'lucide-react';
import { GAME_KEYS, normalizeGameStats, formatBankroll, formatCurrency } from '@/lib/casinoSessionStore';
import ChipsHistoryChart from '@/components/casino/ChipsHistoryChart';
import GameProfitChart from '@/components/casino/GameProfitChart';

const GAME_LABELS = {
  blackjack: 'Blackjack',
  freebet: 'Free Bet Blackjack',
  spanish21: 'Spanish 21',
  blackjackswitch: 'Blackjack Switch',
  doubledownmadness: 'Double Down Madness',
  roulette: 'Roulette',
  baccarat: 'Baccarat',
  craps: 'Craps',
  ultimateth: "Ultimate Hold 'Em",
  threecard: '3 Card Poker',
  caribbeanstud: 'Caribbean Stud',
  crazy4poker: 'Crazy 4 Poker',
  highcardflush: 'High Card Flush',
  djwild: 'DJ Wild Poker',
  casinowar: 'Casino War',
  videopoker: 'Video Poker',
  paigow: 'Face Up Pai Gow',
  mississippistud: 'Mississippi Stud',
  letitride: 'Let It Ride',
  sicbo: 'Sic Bo',
  keno: 'Keno',
};

function formatSignedNet(val) {
  const n = Math.round(Number(val) || 0);
  if (n > 0) return `+${formatCurrency(n)}`;
  if (n < 0) return `-${formatCurrency(Math.abs(n))}`;
  return '0';
}

export default function CompletedCasinoSessionModal({ session, onClose, onDelete }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [chartPlayerId, setChartPlayerId] = useState('group');
  if (!session) return null;

  const isCompleted = session.status === 'completed' || (session.bankroll || 0) <= 0;
  const sessionTitle = session.name || (isCompleted ? 'Completed Casino Session' : 'Live Casino Session');
  const completedDate = session.completedAt
    ? new Date(session.completedAt).toLocaleString()
    : session.lastPlayed
    ? new Date(session.lastPlayed).toLocaleString()
    : '';

  const isFriendsSession = session.mode === 'friends' && Array.isArray(session.players) && session.players.length > 0;
  const initialBal = isFriendsSession
    ? session.players.reduce((sum, p) => sum + (p.initialBankroll || session.startingBankroll || 1000), 0)
    : (session.initialBankroll || 1000);
  const finalBal = isFriendsSession
    ? session.players.reduce((sum, p) => sum + (p.bankroll || 0), 0)
    : (session.bankroll || 0);
  const netProfit = finalBal - initialBal;
  const isProfit = netProfit > 0;
  const isBust = finalBal <= 0;

  const gameStats = normalizeGameStats(session.gameStats);
  const totals = GAME_KEYS.reduce(
    (acc, k) => {
      const g = gameStats[k];
      acc.rounds += g.rounds;
      acc.mainNet += g.mainNet;
      acc.sideNet += g.sideNet;
      acc.totalNet += g.totalNet;
      return acc;
    },
    { rounds: 0, mainNet: 0, sideNet: 0, totalNet: 0 }
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-[#141820] border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-200">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-start justify-between gap-4 bg-[#181d27]">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              {session.mode === 'friends' ? (
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300 bg-amber-950/80 border border-amber-600/50 px-2 py-0.5 rounded">
                  <Users size={12} /> Friends Table ({session.players?.length || 2} Players)
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300 bg-emerald-950/80 border border-emerald-600/50 px-2 py-0.5 rounded">
                  <Sparkles size={12} /> Solo Session
                </span>
              )}
              {session.houseRulesMode === 'advantage' ? (
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300 bg-sky-950/90 border border-sky-500/60 px-2 py-0.5 rounded">
                  Advantage Rules
                </span>
              ) : session.houseRulesMode === 'rigged' ? (
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-300 bg-rose-950/90 border border-rose-500/60 px-2 py-0.5 rounded">
                  Rigged Rules
                </span>
              ) : session.houseRulesMode === 'unfair' ? (
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 bg-amber-950/80 border border-amber-500/50 px-2 py-0.5 rounded">
                  Unfair Rules
                </span>
              ) : null}
              {isBust ? (
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-300 bg-rose-950/80 border border-rose-600/50 px-2 py-0.5 rounded">
                  Busted / Finished
                </span>
              ) : (
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${
                  isProfit
                    ? 'text-emerald-300 bg-emerald-950 border-emerald-500/50'
                    : netProfit < 0
                    ? 'text-rose-300 bg-rose-950 border-rose-500/50'
                    : 'text-slate-300 bg-slate-800 border-slate-600'
                }`}>
                  {netProfit === 0 ? 'Even (0)' : `${formatSignedNet(netProfit)} ${isCompleted ? 'Net' : 'Live Net'}`}
                </span>
              )}
              {!isCompleted && !isBust && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300 bg-sky-950/80 border border-sky-600/50 px-2 py-0.5 rounded">
                  In Progress
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-white truncate">{sessionTitle}</h2>
            {completedDate && (
              <div className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                <Calendar size={13} className="text-slate-500" /> {isCompleted ? 'Completed' : 'Last Played'}: {completedDate}
              </div>
            )}
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-[#181d27] border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">Initial Bankroll</span>
              <span className="text-base font-extrabold text-white">{formatBankroll(initialBal)}</span>
            </div>
            <div className="bg-[#181d27] border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">
                {isCompleted ? 'Final Bankroll' : 'Current Bankroll'}
              </span>
              <span className={`text-base font-extrabold ${finalBal > initialBal ? 'text-emerald-400' : finalBal === 0 ? 'text-rose-400' : 'text-amber-300'}`}>
                {formatBankroll(finalBal)}
              </span>
            </div>
            <div className="bg-[#181d27] border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">Peak Bankroll</span>
              <span className="text-base font-extrabold text-amber-300">{formatBankroll(session.peakBankroll || initialBal)}</span>
            </div>
            <div className="bg-[#181d27] border border-slate-800 rounded-xl p-3 text-center">
              <span className="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">Total Rounds</span>
              <span className="text-base font-extrabold text-white">{session.roundsPlayed || 0}</span>
            </div>
          </div>

          {/* Win / Loss Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-[#181d27] border border-emerald-900/50 rounded-xl p-3.5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <TrendingUp size={20} />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Biggest Single Round Win</span>
                <span className="text-lg font-black text-emerald-400">
                  +{formatCurrency(Math.round(session.biggestWin || 0))}
                </span>
              </div>
            </div>

            <div className="bg-[#181d27] border border-rose-900/50 rounded-xl p-3.5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0">
                <TrendingDown size={20} />
              </div>
              <div>
                <span className="text-[10px] text-slate-400 font-bold uppercase block">Biggest Single Round Loss</span>
                <span className="text-lg font-black text-rose-400">
                  -{formatCurrency(Math.round(session.biggestLoss || 0))}
                </span>
              </div>
            </div>
          </div>

          {/* Chips Over Time Graph */}
          {(() => {
            const isFriends = session.mode === 'friends' && Array.isArray(session.players) && session.players.length > 0;
            const selectedPlayer = isFriends && chartPlayerId !== 'group'
              ? session.players.find((p) => p.id === chartPlayerId) || null
              : null;
            const chartHistory = selectedPlayer ? selectedPlayer.chipHistory : session.chipHistory;
            const chartInitial = selectedPlayer
              ? (selectedPlayer.initialBankroll || session.startingBankroll || 1000)
              : initialBal;
            const chartCurrent = selectedPlayer
              ? (selectedPlayer.bankroll || 0)
              : finalBal;
            const chartRounds = selectedPlayer
              ? (selectedPlayer.roundsPlayed || 0)
              : (session.roundsPlayed || 0);

            return (
              <div className="space-y-2">
                {isFriends && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setChartPlayerId('group')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border transition-colors ${
                        !selectedPlayer
                          ? 'bg-amber-400 text-black border-amber-300'
                          : 'bg-[#181d27] text-emerald-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      Table Total
                    </button>
                    {session.players.map((p, i) => (
                      <button
                        key={p.id || i}
                        type="button"
                        onClick={() => setChartPlayerId(p.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer border transition-colors ${
                          selectedPlayer?.id === p.id
                            ? 'bg-amber-400 text-black border-amber-300'
                            : 'bg-[#181d27] text-emerald-300 border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                )}
                <ChipsHistoryChart
                  history={chartHistory}
                  initialBankroll={chartInitial}
                  currentBankroll={chartCurrent}
                  roundsPlayed={chartRounds}
                  theme="slate"
                />
              </div>
            );
          })()}

          {/* Per-game profit graph: one game at a time, chosen from games actually played */}
          {(() => {
            const isFriends = session.mode === 'friends' && Array.isArray(session.players) && session.players.length > 0;
            const selectedPlayer = isFriends && chartPlayerId !== 'group'
              ? session.players.find((p) => p.id === chartPlayerId) || null
              : null;
            return (
              <GameProfitChart
                gameHistory={selectedPlayer ? selectedPlayer.gameHistory : session.gameHistory}
                gameStats={selectedPlayer ? selectedPlayer.gameStats : session.gameStats}
                theme="slate"
              />
            );
          })()}

          {/* Per-Game Breakdown: Rounds, Main Bets P/L, Side Bets P/L, Total P/L */}
          <div className="bg-[#181d27] border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                <BarChart3 size={14} /> Game-by-Game Profit &amp; Loss
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="py-2 pr-3 font-bold">Game</th>
                    <th className="py-2 px-2 text-right font-bold">Rounds</th>
                    <th className="py-2 px-2 text-right font-bold">Main Bets</th>
                    <th className="py-2 px-2 text-right font-bold">Side Bets</th>
                    <th className="py-2 pl-2 text-right font-bold">Total P/L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono">
                  {GAME_KEYS.filter((key) => gameStats[key]?.rounds > 0).length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-3 text-center font-sans text-slate-400">
                        No games played yet in this session.
                      </td>
                    </tr>
                  ) : (
                    GAME_KEYS.filter((key) => gameStats[key]?.rounds > 0).map((key) => {
                      const g = gameStats[key];
                      const mainCls = g.mainNet > 0 ? 'text-emerald-400' : g.mainNet < 0 ? 'text-rose-400' : 'text-slate-400';
                      const sideCls = g.sideNet > 0 ? 'text-emerald-400' : g.sideNet < 0 ? 'text-rose-400' : 'text-slate-400';
                      const totCls = g.totalNet > 0 ? 'text-emerald-300 font-bold' : g.totalNet < 0 ? 'text-rose-300 font-bold' : 'text-slate-300';
                      return (
                        <tr key={key} className="hover:bg-slate-800/30">
                          <td className="py-2 pr-3 font-sans font-semibold text-white">{GAME_LABELS[key] || key}</td>
                          <td className="py-2 px-2 text-right text-slate-300">{g.rounds}</td>
                          <td className={`py-2 px-2 text-right ${mainCls}`}>{formatSignedNet(g.mainNet)}</td>
                          <td className={`py-2 px-2 text-right ${sideCls}`}>{(key === 'roulette' || key === 'videopoker' || key === 'sicbo' || key === 'keno') ? '—' : formatSignedNet(g.sideNet)}</td>
                          <td className={`py-2 pl-2 text-right ${totCls}`}>{formatSignedNet(g.totalNet)}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-700 bg-[#12151c] font-mono font-bold">
                    <td className="py-2.5 pr-3 pl-2 font-sans text-amber-300 uppercase text-[11px]">Total All Games</td>
                    <td className="py-2.5 px-2 text-right text-white">{totals.rounds > 0 ? totals.rounds : (session.roundsPlayed || 0)}</td>
                    <td className={`py-2.5 px-2 text-right ${totals.mainNet > 0 ? 'text-emerald-400' : totals.mainNet < 0 ? 'text-rose-400' : 'text-slate-300'}`}>
                      {formatSignedNet(totals.mainNet)}
                    </td>
                    <td className={`py-2.5 px-2 text-right ${totals.sideNet > 0 ? 'text-emerald-400' : totals.sideNet < 0 ? 'text-rose-400' : 'text-slate-300'}`}>
                      {formatSignedNet(totals.sideNet)}
                    </td>
                    <td className={`py-2.5 pl-2 pr-2 text-right ${
                      (totals.rounds > 0 ? totals.totalNet : netProfit) > 0
                        ? 'text-emerald-300'
                        : (totals.rounds > 0 ? totals.totalNet : netProfit) < 0
                        ? 'text-rose-300'
                        : 'text-white'
                    }`}>
                      {formatSignedNet(totals.rounds > 0 ? totals.totalNet : netProfit)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Multiplayer Player Roster Breakdown */}
          {session.mode === 'friends' && session.players && session.players.length > 0 && (
            <div className="bg-[#181d27] border border-slate-800 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Users size={14} /> Player Performances
                </span>
                <span className="text-xs text-slate-400">
                  Dealer: <strong className="text-white">{session.assignedDealer || 'House'}</strong>
                </span>
              </div>

              <div className="space-y-2">
                {session.players.map((p, idx) => {
                  const pInitial = p.initialBankroll || session.startingBankroll || 1000;
                  const pProfit = (p.bankroll || 0) - pInitial;
                  const isDealer = p.name === session.assignedDealer;
                  const pStats = normalizeGameStats(p.gameStats);
                  const pTotals = GAME_KEYS.reduce(
                    (acc, k) => {
                      acc.mainNet += pStats[k].mainNet;
                      acc.sideNet += pStats[k].sideNet;
                      return acc;
                    },
                    { mainNet: 0, sideNet: 0 }
                  );

                  return (
                    <div
                      key={p.id || idx}
                      className="p-2.5 rounded-lg bg-[#12151c] border border-slate-800 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center text-[10px] font-bold shrink-0">
                          {idx + 1}
                        </span>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-white truncate">{p.name}</span>
                            {isDealer && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-amber-500 text-black uppercase">
                                Dealer
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 block">
                            Peak: {formatBankroll(p.peakBankroll || p.bankroll || pInitial)} · {p.roundsPlayed || 0} rounds
                            {(pTotals.mainNet !== 0 || pTotals.sideNet !== 0) && (
                              <> · Main: <span className={pTotals.mainNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{formatSignedNet(pTotals.mainNet)}</span> · Side: <span className={pTotals.sideNet >= 0 ? 'text-emerald-400' : 'text-rose-400'}>{formatSignedNet(pTotals.sideNet)}</span></>
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="font-extrabold text-sm block text-white">
                          {formatBankroll(p.bankroll || 0)}
                        </span>
                        <span className={`text-[11px] font-bold ${pProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {pProfit >= 0 ? `+${formatBankroll(pProfit)}` : `-${formatBankroll(Math.abs(pProfit))}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-[#181d27] flex items-center justify-between">
          {onDelete ? (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onDelete(session.id);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-semibold cursor-pointer transition-colors"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="px-3.5 py-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900 border border-rose-800/40 text-rose-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Trash2 size={14} /> Delete Record
              </button>
            )
          ) : <div />}

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 cursor-pointer transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
