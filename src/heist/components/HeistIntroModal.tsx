import React from 'react';
import {
  ArrowRight,
  Coins,
  Eye,
  Layers,
  Lock,
  LogOut,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  COLLATERAL_RELOCK_FLOOR,
  GAME_REGISTRY,
  INITIAL_REVEALED_CARDS,
  MAX_BANKROLL,
  MAX_PAID_SCOUTS,
  SCOUT_COSTS,
  STARTING_BANKROLL,
  VAULT_UNLOCK_THRESHOLD,
} from '../config';
import type { HeistRunState } from '../types';
import { WING_META, getCardEffectDisplay } from './HeistHudBar';

export interface HeistIntroModalProps {
  isOpen: boolean;
  runState: HeistRunState;
  onContinueToDeck: () => void;
  onExitToMenu: () => void;
}

export default function HeistIntroModal({
  isOpen,
  runState,
  onContinueToDeck,
  onExitToMenu,
}: HeistIntroModalProps) {
  if (!isOpen) {
    return null;
  }

  const revealedCards = runState.baseCards.filter((card) => card.isRevealed);
  const hiddenCount = runState.baseCards.length - revealedCards.length;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b130f] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="heist-intro-title"
    >
      <div className="min-h-full flex flex-col justify-between max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 gap-6">
        <div className="space-y-6">
          {/* Header */}
          <div className="rounded-2xl bg-[#08100c] border border-emerald-800/70 p-5 sm:p-6 flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Run Briefing · Seed #{runState.seed}
              </div>
              <h1
                id="heist-intro-title"
                className="text-xl sm:text-2xl font-black text-white"
              >
                Welcome to House Deck Heist
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
                Drafted across 4 Wings and 20 tables under Fair rules. Unlock all 52 cards (40 Base + 12 Vault) and finish strictly above{' '}
                <span className="text-amber-300 font-bold font-mono tabular-nums">
                  {STARTING_BANKROLL.toLocaleString('en-US')}
                </span>{' '}
                chips to win the run.
              </p>
            </div>

            <div className="rounded-xl bg-[#111915] border border-amber-500/40 px-4 py-3 text-right shrink-0">
              <div className="text-[11px] text-slate-400">Starting Bankroll</div>
              <div className="text-lg font-black text-amber-300 font-mono tabular-nums">
                {runState.bankroll.toLocaleString('en-US')}
              </div>
              <div className="text-[10px] text-slate-400 font-mono tabular-nums">
                Cap {MAX_BANKROLL.toLocaleString('en-US')}
              </div>
            </div>
          </div>

          {/* What to Expect Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="rounded-2xl bg-[#111915] border border-emerald-800/60 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Layers size={16} className="text-amber-300 shrink-0" />
                <span>4 Wings, 20 Active Tables</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Each Wing holds 5 tables with base limits of <span className="font-mono text-white">5–25</span>.{' '}
                <strong className="text-white">Blackjack</strong> is guaranteed in every run, and the Hearts Wing always drafts <strong className="text-white">2 of Baccarat, Roulette and Craps</strong> alongside drafted variants and poker tables (the third can still appear as a filler).
              </p>
            </div>

            <div className="rounded-2xl bg-[#111915] border border-emerald-800/60 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Sparkles size={16} className="text-emerald-300 shrink-0" />
                <span>Objective Pairs &amp; Hidden Cards</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Every table hosts 2 Base cards tied to seeded pairs of its <span className="font-mono text-white">A / B / C / D</span> objectives (all objectives require winning the hand). Ranks <span className="font-mono text-emerald-300">2–6</span> grant Perks; <span className="font-mono text-rose-300">7–J</span> apply Curses—and 3 Foreign cards per Wing target a different suit.
              </p>
            </div>

            <div className="rounded-2xl bg-[#111915] border border-emerald-800/60 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Eye size={16} className="text-sky-300 shrink-0" />
                <span>Scouting &amp; Backroom Shop</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Only <strong className="text-white">{INITIAL_REVEALED_CARDS}</strong> Base cards start face-up;{' '}
                <strong className="text-white">{hiddenCount}</strong> remain hidden. You have up to{' '}
                <span className="font-mono text-white">{MAX_PAID_SCOUTS}</span> paid scouts ({SCOUT_COSTS.join(' / ')}) plus Shop tools inside Deck &amp; Vault to inspect cards, reveal pairings, or trim targets.
              </p>
            </div>

            <div className="rounded-2xl bg-[#111915] border border-emerald-800/60 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Lock size={16} className="text-amber-300 shrink-0" />
                <span>The Vault, Collateral &amp; Lockdown</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Unlock <span className="font-mono text-white">{VAULT_UNLOCK_THRESHOLD}/40</span> Base cards to open the Vault and clear <span className="font-mono text-white">Q → K → A</span> waves (equip up to 2 at once). Stay at or above{' '}
                <span className="font-mono text-amber-300">{COLLATERAL_RELOCK_FLOOR.toLocaleString('en-US')}</span> chips to avoid Collateral re-locks, and prepare for Lockdown at <span className="font-mono text-white">51/52</span>.
              </p>
            </div>
          </div>

          {/* 7 Starter Revealed Cards Preview */}
          <div className="rounded-2xl bg-[#111915] border border-emerald-800/60 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy size={16} className="text-amber-300 shrink-0" />
                <h2 className="text-sm font-bold text-white">
                  Your {revealedCards.length} Initial Revealed Cards
                </h2>
              </div>
              <span className="text-[11px] text-slate-400">
                {hiddenCount} cards remain face-down across the floor
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {revealedCards.map((card) => {
                const suitMeta = WING_META[card.targetWing];
                const effect = getCardEffectDisplay(card);
                const hostGame = GAME_REGISTRY[card.hostedOnGameId];
                const isForeign = hostGame ? hostGame.wing !== card.targetWing : false;

                return (
                  <div
                    key={card.id}
                    className={`rounded-xl border p-3 space-y-1 ${
                      card.kind === 'perk'
                        ? 'bg-[#0b1f14] border-emerald-500/40'
                        : 'bg-[#1f1014] border-rose-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className={`font-black ${suitMeta.accentClass}`}>
                        {card.rank}
                        {suitMeta.symbol}
                      </span>
                      <span className="text-[10px] text-slate-300 truncate">
                        {isForeign ? `Foreign → ${suitMeta.shortName}` : suitMeta.shortName}
                      </span>
                    </div>
                    <div
                      className={`text-xs font-bold truncate ${
                        card.kind === 'perk' ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {effect.name}
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">
                      On: <span className="text-white font-semibold">{hostGame?.displayName ?? card.hostedOnGameId}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-[#08100c] border border-emerald-900/70 px-4 py-3 flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <Coins size={15} className="text-amber-300 shrink-0" />
            <span>
              Next step: open <strong className="text-white">Deck &amp; Vault</strong> to inspect all 4 Wings and pick your opening table.
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-emerald-900/70">
          <button
            type="button"
            onClick={onExitToMenu}
            className="px-4 py-2.5 rounded-xl bg-[#161a22] hover:bg-[#222832] border border-slate-700 text-slate-300 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <LogOut size={14} /> Exit to Menu
          </button>

          <button
            type="button"
            onClick={onContinueToDeck}
            className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm inline-flex items-center gap-2 cursor-pointer transition-colors shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            Open Deck &amp; Vault <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
