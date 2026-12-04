import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, ShieldAlert, Sparkles, X } from 'lucide-react';
import { GAME_REGISTRY, PERK_VALUES } from '../config';
import type { BaseRank, HeistRunState, WingId } from '../types';
import type { WingEffectsSummary } from '../useHeistRun';
import {
  VAULT_ARCHETYPE_META,
  WING_META,
  WING_ORDER,
  getCardEffectDisplay,
} from './HeistHudBar';

const RANK_ORDER: readonly BaseRank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 'J'];
const SUIT_TABS: readonly WingId[] = ['spades', 'hearts', 'diamonds', 'clubs'];

export interface HeistModifiersModalProps {
  isOpen: boolean;
  onClose: () => void;
  runState: HeistRunState;
  activeGameId: string;
  activeWingEffects: Record<WingId, WingEffectsSummary>;
}

export default function HeistModifiersModal({
  isOpen,
  onClose,
  runState,
  activeGameId,
  activeWingEffects,
}: HeistModifiersModalProps) {
  const defaultSuit: WingId =
    WING_ORDER.find((w) => runState.wings[w]?.activeGameIds.includes(activeGameId)) ??
    GAME_REGISTRY[activeGameId]?.wing ??
    'spades';

  const [selectedSuit, setSelectedSuit] = useState<WingId>(defaultSuit);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedSuit(defaultSuit);
  }, [isOpen, defaultSuit]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const suitMeta = WING_META[selectedSuit];
  const wingState = runState.wings[selectedSuit];
  const effects = activeWingEffects[selectedSuit];
  const collectedBaseCards = runState.baseCards
    .filter((c) => c.targetWing === selectedSuit && c.isUnlocked)
    .sort((a, b) => RANK_ORDER.indexOf(a.rank) - RANK_ORDER.indexOf(b.rank));

  const collectedVaultCards = runState.vault.cards.filter(
    (c) => c.id.startsWith(`${selectedSuit}_`) && c.isUnlocked,
  );

  const pushInterval = PERK_VALUES.push_protection_interval;
  const hasPushProtection = effects?.perks.includes('push_protection');
  const lockdownActive =
    runState.vault.lockdownActive ||
    WING_ORDER.some((w) => activeWingEffects[w]?.lockdownActive);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Suit Modifiers and Collected Cards"
      onClick={onClose}
    >
      <div
        className="bg-[#0c2214] border-2 border-emerald-500/70 rounded-3xl w-full max-w-2xl p-6 shadow-2xl space-y-4 relative max-h-[90vh] overflow-y-auto text-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Modifiers Modal"
          className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
        >
          <X size={18} />
        </button>

        <div className="flex items-center gap-2 text-emerald-300 font-black text-lg border-b border-emerald-800 pb-2.5 pr-8">
          <Sparkles size={20} className="text-amber-300 shrink-0" />
          <span>
            Suit Modifiers &amp; Collected Cards —{' '}
            <span className={suitMeta.accentClass}>
              {suitMeta.symbol} {suitMeta.shortName}
            </span>
          </span>
        </div>

        {/* Suit Selector Tabs */}
        <div className="grid grid-cols-4 gap-2">
          {SUIT_TABS.map((sId) => {
            const meta = WING_META[sId];
            const count = runState.baseCards.filter(
              (c) => c.targetWing === sId && c.isUnlocked,
            ).length;
            const isSelected = selectedSuit === sId;
            return (
              <button
                key={sId}
                type="button"
                onClick={() => setSelectedSuit(sId)}
                className={`rounded-xl border px-2.5 py-2 text-xs font-bold cursor-pointer transition-colors flex items-center justify-between gap-1 ${
                  isSelected
                    ? 'bg-[#163120] border-amber-400 text-white'
                    : 'bg-[#07160c] hover:bg-[#0e2315] border-emerald-800/60 text-slate-300'
                }`}
              >
                <span className="inline-flex items-center gap-1 truncate">
                  <span className={meta.accentClass}>{meta.symbol}</span>
                  <span>{meta.shortName}</span>
                </span>
                <span className="font-mono tabular-nums text-[11px] text-emerald-300 shrink-0">
                  {count}/10
                </span>
              </button>
            );
          })}
        </div>

        {/* Status Badges for Selected Suit */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-[#06180c] border border-emerald-700/60 text-emerald-200 font-mono tabular-nums">
            Collected: {collectedBaseCards.length}/10 Base · {collectedVaultCards.length}/3 Vault
          </span>
          {hasPushProtection && wingState && (
            <span className="px-2.5 py-1 rounded-lg bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 font-mono tabular-nums">
              Push Protection: {wingState.pushSaveCounter % pushInterval}/{pushInterval}
            </span>
          )}
          {effects?.quarantineGameId && effects.quarantineRoundsLeft > 0 && (
            <span className="px-2.5 py-1 rounded-lg bg-amber-950/80 border border-amber-500/50 text-amber-200 inline-flex items-center gap-1 font-mono tabular-nums">
              <ShieldAlert size={12} />
              Quarantined to{' '}
              {GAME_REGISTRY[effects.quarantineGameId]?.displayName ?? effects.quarantineGameId}{' '}
              ({effects.quarantineRoundsLeft} left)
            </span>
          )}
          {lockdownActive && (
            <span className="px-2.5 py-1 rounded-lg bg-rose-700/90 border border-rose-400 text-white inline-flex items-center gap-1 font-bold">
              <Lock size={12} /> Lockdown (+5 Min Bet, 5% House Rake)
            </span>
          )}
        </div>

        {/* Collected Base Suit Cards */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wide text-amber-300">
            Collected {suitMeta.shortName} Base Cards ({collectedBaseCards.length}/10)
          </h3>

          {collectedBaseCards.length === 0 ? (
            <div className="rounded-xl bg-[#06180c] border border-emerald-800/60 p-4 text-xs text-slate-400 text-center">
              No {suitMeta.shortName} cards have been collected yet. Complete objectives on tables to unlock cards targeting {suitMeta.shortName}.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {collectedBaseCards.map((card) => {
                const effect = getCardEffectDisplay(card);
                const hostName =
                  GAME_REGISTRY[card.hostedOnGameId]?.displayName ?? card.hostedOnGameId;
                const isPerk = card.kind === 'perk';

                return (
                  <div
                    key={card.id}
                    className={`rounded-xl border p-3 space-y-1.5 ${
                      isPerk
                        ? 'bg-[#081f13] border-emerald-500/50'
                        : 'bg-[#211014] border-rose-500/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`text-base font-black ${suitMeta.accentClass}`}>
                          {card.rank}
                          {suitMeta.symbol}
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            isPerk ? 'text-emerald-200' : 'text-rose-200'
                          }`}
                        >
                          {effect.name}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                          isPerk
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                            : 'bg-rose-950 text-rose-300 border border-rose-500/40'
                        }`}
                      >
                        {isPerk ? 'Perk' : 'Curse'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug">
                      {effect.description}
                    </p>
                    <div className="text-[10px] text-slate-400">
                      Unlocked from: <span className="text-slate-200 font-semibold">{hostName}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Collected Vault Cards for this Suit */}
        {collectedVaultCards.length > 0 && (
          <div className="space-y-2.5 pt-2 border-t border-emerald-800/60">
            <h3 className="text-xs font-bold uppercase tracking-wide text-amber-300">
              Collected {suitMeta.shortName} Vault Cards ({collectedVaultCards.length}/3)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {collectedVaultCards.map((vc) => {
                const archMeta = VAULT_ARCHETYPE_META[vc.archetype];
                return (
                  <div
                    key={vc.id}
                    className="rounded-xl bg-[#0c2416] border border-emerald-500/60 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-base font-black ${suitMeta.accentClass}`}>
                        {vc.rank}
                        {suitMeta.symbol}
                      </span>
                      <span className="text-[10px] font-bold text-emerald-300 inline-flex items-center gap-1">
                        <CheckCircle2 size={11} /> Unlocked
                      </span>
                    </div>
                    <div className="text-xs font-bold text-white">
                      {vc.archetype} · {archMeta.name}
                    </div>
                    <p className="text-[11px] text-slate-300 leading-snug">
                      {archMeta.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
