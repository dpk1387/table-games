import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Clock,
  Trash2,
  FolderOpen,
  Calendar,
  Eye,
  Sparkles,
  BookOpen,
  Trophy,
  Crown,
} from 'lucide-react';
import {
  getCasinoSessions,
  deleteCasinoSession,
  clearAllActiveCasinoSessions,
  clearAllCompletedCasinoSessions,
  setActiveCasinoSessionId,
  createCasinoSession,
  subscribeCasinoSessions,
  formatBankroll,
} from '@/lib/casinoSessionStore';
import CasinoSetupDialog from '@/components/poker/CasinoSetupDialog';
import CompletedCasinoSessionModal from '@/components/poker/CompletedCasinoSessionModal';

export default function StartScreen() {
  const navigate = useNavigate();

  // Sessions state from unified casino session store
  const [sessions, setSessions] = useState(() => getCasinoSessions());
  const [sessionTab, setSessionTab] = useState('in_progress'); // 'in_progress' | 'completed'

  // Modals
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [viewingCompletedSession, setViewingCompletedSession] = useState(null);

  useEffect(() => {
    setSessions(getCasinoSessions());
    const unsub = subscribeCasinoSessions((updated) => {
      setSessions(updated);
    });
    return () => unsub();
  }, []);

  const [confirmClearActive, setConfirmClearActive] = useState(false);
  const [confirmClearCompleted, setConfirmClearCompleted] = useState(false);

  const handleResumeCasinoSession = (id) => {
    setActiveCasinoSessionId(id);
    navigate('/casino');
  };

  const handleDeleteSession = (id) => {
    const updated = deleteCasinoSession(id);
    setSessions(updated);
  };

  const handleClearActive = () => {
    const updated = clearAllActiveCasinoSessions();
    setSessions(updated);
    setConfirmClearActive(false);
  };

  const handleClearCompleted = () => {
    const updated = clearAllCompletedCasinoSessions();
    setSessions(updated);
    setConfirmClearCompleted(false);
  };

  const handleSaveNewSession = (config) => {
    createCasinoSession(config);
    setShowSetupModal(false);
    navigate('/casino');
  };

  const activeSessions = sessions.filter(
    (s) => s.status !== 'completed' && s.bankroll > 0
  );
  const completedSessions = sessions.filter(
    (s) => s.status === 'completed' || s.bankroll <= 0
  );

  return (
    <div className="min-h-screen bg-[#121417] flex items-center justify-center p-4 sm:p-6 relative font-sans">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 shadow">
              <Sparkles size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">
                Live Casino Lounge
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Play Blackjack, Roulette, Baccarat, Craps, Table Games, Video Poker, Sic Bo &amp; Keno, or take on solo Challenges.
              </p>
            </div>
          </div>
          <a
            href="https://casino.mintlify.site/getting-started/quickstart"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 shadow flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <BookOpen size={14} /> Documentation
          </a>
        </div>

        {/* Primary Action Buttons: Play Solo and Challenges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-6">
          <button
            type="button"
            onClick={() => setShowSetupModal(true)}
            className="group rounded-2xl bg-gradient-to-br from-[#1b3424] via-[#14281c] to-[#0f1e15] hover:from-[#23452f] hover:to-[#173022] border-2 border-emerald-500/70 hover:border-emerald-400 p-4 flex flex-col items-start gap-3 cursor-pointer shadow-xl transition-all active:scale-[0.99] text-left"
          >
            <div className="flex items-center justify-between w-full">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform shadow">
                <Sparkles size={20} />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-950 border border-emerald-500/40 text-emerald-300">
                Single Player
              </span>
            </div>
            <div>
              <span className="text-base font-bold text-white block group-hover:text-emerald-300 transition-colors">
                Play Solo
              </span>
              <span className="text-xs text-emerald-200/70 block mt-0.5">
                New single player table · Blackjack, Roulette, Baccarat, Craps &amp; Table Games
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/casino?challenges=1')}
            className="group rounded-2xl bg-gradient-to-br from-[#2b1636] via-[#221129] to-[#180c1e] hover:from-[#3a1d48] hover:to-[#241129] border-2 border-purple-500/70 hover:border-purple-400 p-4 flex flex-col items-start gap-3 cursor-pointer shadow-xl transition-all active:scale-[0.99] text-left"
          >
            <div className="flex items-center justify-between w-full">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-300 group-hover:scale-105 transition-transform shadow">
                <Trophy size={20} />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-purple-950 border border-purple-500/40 text-purple-300">
                1–5 Units
              </span>
            </div>
            <div>
              <span className="text-base font-bold text-white block group-hover:text-purple-200 transition-colors">
                Challenges
              </span>
              <span className="text-xs text-purple-200/70 block mt-0.5">
                Beat each game&apos;s goal on its own isolated bankroll · Track progress &amp; stats
              </span>
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate('/heist')}
          data-testid="heist-entry"
          className="group w-full mb-6 rounded-2xl bg-gradient-to-r from-[#2a1d06] via-[#3a2708] to-[#241804] hover:from-[#3d2a08] hover:to-[#33220a] border-2 border-amber-500/70 hover:border-amber-400 p-4 flex items-center gap-4 cursor-pointer shadow-xl transition-all active:scale-[0.99] text-left"
        >
          <div className="w-12 h-12 shrink-0 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-300 group-hover:scale-105 transition-transform shadow">
            <Crown size={24} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-bold text-white group-hover:text-amber-200 transition-colors">The House Deck Heist</span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-950 border border-amber-500/40 text-amber-300">
                Endgame
              </span>
            </div>
            <span className="text-xs text-amber-200/70 block mt-0.5">
              20 random games, one 2,500-unit bankroll · Collect 40 perk and curse cards, then the 12-card vault
            </span>
          </div>
          <span className="hidden sm:block text-2xl text-amber-400/70 group-hover:text-amber-300">→</span>
        </button>

        <div className="rounded-xl border border-[#2a2f37] bg-[#1a1d22] p-4 shadow-xl">
          {/* Segmented Control Tabs */}
          <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-[#2a2f37]">
            <div className="flex items-center gap-1 bg-[#121417] p-1 rounded-lg border border-[#2a2f37]">
              <button
                type="button"
                onClick={() => {
                  setSessionTab('in_progress');
                  setConfirmClearCompleted(false);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  sessionTab === 'in_progress'
                    ? 'bg-[#2a2f37] text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Clock size={13} /> In Progress{' '}
                {activeSessions.length > 0 ? `(${activeSessions.length})` : ''}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSessionTab('completed');
                  setConfirmClearActive(false);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  sessionTab === 'completed'
                    ? 'bg-[#2a2f37] text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FolderOpen size={13} /> Complete Sessions{' '}
                {completedSessions.length > 0 ? `(${completedSessions.length})` : ''}
              </button>
            </div>

            {sessionTab === 'in_progress' && activeSessions.length > 0 && (
              confirmClearActive ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleClearActive}
                    className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer transition-colors"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearActive(false)}
                    className="px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 text-[11px] font-semibold cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearActive(true)}
                  className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                  title="Delete all in-progress sessions"
                >
                  <Trash2 size={12} /> Clear all
                </button>
              )
            )}

            {sessionTab === 'completed' && completedSessions.length > 0 && (
              confirmClearCompleted ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleClearCompleted}
                    className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer transition-colors"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearCompleted(false)}
                    className="px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 text-[11px] font-semibold cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearCompleted(true)}
                  className="text-[11px] text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
                  title="Clear all completed records"
                >
                  <Trash2 size={12} /> Clear all
                </button>
              )
            )}
          </div>

          {/* TAB 1: IN PROGRESS SESSIONS */}
          {sessionTab === 'in_progress' && (
            <div className="space-y-2.5">
              {activeSessions.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <div className="text-slate-500 text-xs">
                    No in-progress casino sessions found.
                  </div>
                  <div className="text-slate-400 text-xs">
                    Click <strong className="text-emerald-400">Play Solo</strong> to start a session, or{' '}
                    <strong className="text-purple-300">Challenges</strong> above to play a challenge!
                  </div>
                </div>
              ) : (
                activeSessions.map((s) => {
                  const displayBal = s.bankroll;

                  return (
                    <div
                      key={s.id}
                      className="rounded-lg border border-[#2a2f37] bg-[#1e2227] hover:bg-[#242a30] hover:border-emerald-500/50 p-3.5 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 border border-emerald-500/40 text-emerald-300 uppercase flex items-center gap-1">
                            <Sparkles size={11} /> Solo
                          </span>
                          {s.houseRulesMode === 'advantage' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-950 border border-sky-500/50 text-sky-300 uppercase">
                              Advantage
                            </span>
                          ) : s.houseRulesMode === 'rigged' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950 border border-rose-500/50 text-rose-300 uppercase">
                              Rigged
                            </span>
                          ) : s.houseRulesMode === 'unfair' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950 border border-amber-500/50 text-amber-300 uppercase">
                              Unfair
                            </span>
                          ) : null}
                          <span className="text-sm font-bold text-white truncate">{s.name}</span>
                        </div>

                        <div className="text-xs text-slate-400 flex items-center gap-2.5 flex-wrap">
                          <span className="text-emerald-300 font-mono font-bold">
                            Bankroll: <span className="text-white">{formatBankroll(displayBal)}</span>
                          </span>
                          <span>·</span>
                          <span>Peak: {formatBankroll(s.peakBankroll || s.initialBankroll || 1000)}</span>
                          <span>·</span>
                          <span>{s.roundsPlayed || 0} rounds</span>
                          {s.lastGame && (
                            <span className="capitalize text-slate-300 bg-slate-800 px-1.5 py-0.5 rounded text-[10px] font-semibold border border-slate-700">
                              {s.lastGame}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setViewingCompletedSession(s);
                          }}
                          title="View session stats"
                          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Eye size={13} /> Stats
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResumeCasinoSession(s.id)}
                          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer transition-colors shadow flex items-center gap-1.5 active:scale-95"
                        >
                          <Play size={13} /> Resume
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSession(s.id);
                          }}
                          title="Delete session"
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 2: COMPLETE SESSIONS */}
          {sessionTab === 'completed' && (
            <div className="space-y-2.5">
              {completedSessions.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  No completed casino sessions yet. When a session finishes or busts, review its complete stats here.
                </div>
              ) : (
                completedSessions.map((cs) => {
                  const isBust = cs.bankroll <= 0;
                  const initialBal = cs.initialBankroll || 1000;
                  const profit = cs.bankroll - initialBal;

                  return (
                    <div
                      key={cs.id}
                      onClick={() => setViewingCompletedSession(cs)}
                      className="rounded-lg border border-[#2a2f37] bg-[#1e2227] hover:bg-[#242a30] hover:border-slate-600 p-3.5 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 border border-emerald-500/40 text-emerald-300 uppercase">
                            Solo
                          </span>
                          {cs.houseRulesMode === 'advantage' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-950 border border-sky-500/50 text-sky-300 uppercase">
                              Advantage
                            </span>
                          ) : cs.houseRulesMode === 'rigged' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950 border border-rose-500/50 text-rose-300 uppercase">
                              Rigged
                            </span>
                          ) : cs.houseRulesMode === 'unfair' ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-950 border border-amber-500/50 text-amber-300 uppercase">
                              Unfair
                            </span>
                          ) : null}
                          <span className="text-sm font-bold text-white truncate">{cs.name}</span>

                          {isBust ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-950 border border-rose-500/40 text-rose-300 uppercase">
                              Busted
                            </span>
                          ) : profit > 0 ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-950 border border-emerald-500/40 text-emerald-300 uppercase">
                              +{formatBankroll(profit)} Profit
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 border border-slate-600 text-slate-300 uppercase">
                              Finished
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-slate-400 flex items-center gap-3 flex-wrap">
                          <span>{cs.roundsPlayed || 0} Rounds</span>
                          <span>·</span>
                          <span>Peak: {formatBankroll(cs.peakBankroll || initialBal)}</span>
                          <span>·</span>
                          <span>Biggest Win: +{formatBankroll(cs.biggestWin || 0)}</span>
                          {cs.completedAt && (
                            <span className="flex items-center gap-1 text-slate-500">
                              <Calendar size={12} /> {new Date(cs.completedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setViewingCompletedSession(cs);
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Eye size={13} /> View Stats
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSession(cs.id);
                          }}
                          title="Delete record"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Casino Session Setup Modal */}
      {showSetupModal && (
        <CasinoSetupDialog
          onSave={handleSaveNewSession}
          onClose={() => setShowSetupModal(false)}
        />
      )}

      {/* Completed Session View Modal */}
      {viewingCompletedSession && (
        <CompletedCasinoSessionModal
          session={viewingCompletedSession}
          onClose={() => setViewingCompletedSession(null)}
          onDelete={(id) => {
            handleDeleteSession(id);
            setViewingCompletedSession(null);
          }}
        />
      )}
    </div>
  );
}
