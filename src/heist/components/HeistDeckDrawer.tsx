import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Lock,
  ScrollText,
  ShieldAlert,
  ShoppingBag,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  GAME_REGISTRY,
  MAX_EQUIPPED_VAULT_CARDS,
  PERK_VALUES,
  VAULT_UNLOCK_THRESHOLD,
} from '../config';
import {
  GAME_OBJECTIVE_TARGETS,
  getDefaultVaultTarget,
} from '../evaluators/evaluatorEngine';
import type {
  CurseId,
  HeistRunState,
  PerkId,
  ShopItemId,
  VaultRank,
  WingId,
} from '../types';
import type { ShopTarget } from '../shop';
import HeistShopPanel from './HeistShopPanel';
import type { WingEffectsSummary } from '../useHeistRun';
import {
  CURSE_META,
  OBJECTIVE_TYPES,
  PERK_META,
  VAULT_ARCHETYPE_META,
  WING_META,
  WING_ORDER,
  getCardEffectDisplay,
  getCardScoutCost,
} from './HeistHudBar';

type DrawerTab = 'wings' | 'vault' | 'log' | 'shop';

const VAULT_WAVES: readonly VaultRank[] = ['Q', 'K', 'A'];
const WING_TOGGLE_ORDER: readonly WingId[] = ['spades', 'hearts', 'diamonds', 'clubs'];

export interface HeistDeckDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  runState: HeistRunState;
  activeGameId: string;
  unlockedBaseCount: number;
  totalUnlockedCount: number;
  currentPeekCost: number;
  activeWingEffects: Record<WingId, WingEffectsSummary>;
  onScoutCard: (cardId: string) => void;
  onToggleEquipVaultCard: (cardId: string) => void;
  onBuyShopItem: (itemId: ShopItemId, target?: ShopTarget) => void;
  onSelectGame?: (gameId: string) => void;
  onAbandonRun: () => void;
}

export default function HeistDeckDrawer({
  isOpen,
  onClose,
  runState,
  activeGameId,
  unlockedBaseCount,
  totalUnlockedCount,
  currentPeekCost,
  activeWingEffects,
  onScoutCard,
  onToggleEquipVaultCard,
  onBuyShopItem,
  onSelectGame,
  onAbandonRun,
}: HeistDeckDrawerProps) {
  const activeGameWing: WingId =
    WING_ORDER.find((w) => runState.wings[w]?.activeGameIds.includes(activeGameId)) ??
    GAME_REGISTRY[activeGameId]?.wing ??
    'spades';

  const isSelectingInitialTable = runState.hasPickedInitialTable === false;

  const [activeTab, setActiveTab] = useState<DrawerTab>('wings');
  const [selectedWing, setSelectedWing] = useState<WingId>(
    isSelectingInitialTable ? 'spades' : activeGameWing,
  );
  const [confirmAbandon, setConfirmAbandon] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedWing(isSelectingInitialTable ? 'spades' : activeGameWing);
    setConfirmAbandon(false);
  }, [isOpen, activeGameWing, isSelectingInitialTable]);

  useEffect(() => {
    if (!isOpen || isSelectingInitialTable) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, isSelectingInitialTable]);

  if (!isOpen) {
    return null;
  }

  const unlockedVaultCount = runState.vault.cards.filter((c) => c.isUnlocked).length;
  const lockdownActive =
    runState.vault.lockdownActive ||
    totalUnlockedCount === 51 ||
    WING_ORDER.some((w) => activeWingEffects[w]?.lockdownActive);

  const roundsPlayed = WING_ORDER.reduce(
    (sum, w) => sum + (runState.wings[w]?.pushSaveCounter ?? 0),
    0,
  );

  // Check if at least one objective across any active game has been completed
  const hasCompletedObjective = Object.values(runState.gameObjectives).some((objMap) =>
    OBJECTIVE_TYPES.some((t) => Boolean(objMap?.[t]?.completed)),
  );

  // Determine if any Wing quarantine currently restricts switching to another game
  const activeQuarantine = WING_ORDER.map((w) => activeWingEffects[w]).find(
    (eff) => eff && eff.quarantineGameId !== null && eff.quarantineRoundsLeft > 0,
  );

  const reversedLogs = [...runState.dealerLog].reverse();

  const wingMeta = WING_META[selectedWing];
  const wingState = runState.wings[selectedWing];
  const effects = activeWingEffects[selectedWing];
  const pushInterval = PERK_VALUES.push_protection_interval;
  const hasPushProtection = effects?.perks.includes('push_protection');

  const handleAbandonClick = () => {
    if (!hasCompletedObjective) {
      onClose();
      onAbandonRun();
      return;
    }
    setConfirmAbandon(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b130f] flex flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="House Deck and Vault"
    >
      {/* Full-Screen Header */}
      <div className="bg-[#08100c] border-b border-emerald-800/70">
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-4 flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg sm:text-xl font-bold text-white">House Deck &amp; Vault</h2>
              {lockdownActive && (
                <span className="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap">
                  <Lock size={11} /> LOCKDOWN
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300 font-mono tabular-nums">
              <span className="text-amber-300 font-bold">
                {runState.bankroll.toLocaleString('en-US')}
              </span>
              <span aria-hidden="true">·</span>
              <span>Rounds {roundsPlayed.toLocaleString('en-US')}</span>
              <span aria-hidden="true">·</span>
              <span>Base {unlockedBaseCount}/40</span>
              <span aria-hidden="true">·</span>
              <span>Vault {unlockedVaultCount}/12</span>
              <span aria-hidden="true">·</span>
              <span>
                {runState.freeScoutsRemaining > 0
                  ? `Free Scouts: ${runState.freeScoutsRemaining}`
                  : runState.paidPeeksCount >= 6
                    ? 'Scouting exhausted (6/6)'
                    : `Scout Cost: ${currentPeekCost}`}
              </span>
              <span aria-hidden="true">·</span>
              <span>Seed #{runState.seed}</span>
            </div>
          </div>

          {isSelectingInitialTable ? (
            <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/50 text-amber-200 text-xs font-bold shrink-0">
              Pick any table to start
            </span>
          ) : (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Deck and Vault"
              className="p-2 rounded-xl bg-[#1a221d] hover:bg-[#243029] border border-emerald-800/60 text-slate-200 cursor-pointer transition-colors shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold"
            >
              <X size={18} />
              <span className="hidden sm:inline">Close</span>
            </button>
          )}
        </div>

        {/* Top-Level Navigation Tabs */}
        <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 pb-3 flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveTab('wings')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
              activeTab === 'wings'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#161f1a] hover:bg-[#1e2a23] text-slate-200'
            }`}
          >
            Wings &amp; Tables
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('vault')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'vault'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#161f1a] hover:bg-[#1e2a23] text-slate-200'
            }`}
          >
            {runState.vault.isOpen ? <Unlock size={13} /> : <Lock size={13} />}
            Vault ({unlockedVaultCount}/12)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('log')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'log'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#161f1a] hover:bg-[#1e2a23] text-slate-200'
            }`}
          >
            <ScrollText size={13} />
            Dealer Log ({runState.dealerLog.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'shop'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-[#161f1a] hover:bg-[#1e2a23] text-slate-200'
            }`}
          >
            <ShoppingBag size={13} />
            Shop
          </button>
        </div>
      </div>

      {/* Full-Screen Scrollable Body */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-6xl mx-auto w-full min-h-full px-4 sm:px-6 py-5 flex flex-col justify-between gap-8">
          <div className="space-y-5">
            {activeTab === 'wings' && (
              <div className="space-y-4">
                {/* 4 Clickable Wing Sections Toggle */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" role="tablist" aria-label="Wing sections">
                  {WING_TOGGLE_ORDER.map((wId) => {
                    const meta = WING_META[wId];
                    const wState = runState.wings[wId];
                    const isSelected = selectedWing === wId;
                    const containsActiveGame = wState?.activeGameIds.includes(activeGameId);
                    const collectedSuitCount = runState.baseCards.filter(
                      (c) => c.targetWing === wId && c.isUnlocked,
                    ).length;

                    return (
                      <button
                        key={wId}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setSelectedWing(wId)}
                        className={`rounded-xl border px-3.5 py-2.5 text-left cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[#16281e] border-amber-400 shadow-lg'
                            : 'bg-[#111915] hover:bg-[#17221c] border-emerald-800/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className={`text-base font-bold ${meta.accentClass}`}>
                              {meta.symbol}
                            </span>
                            <span className="text-xs sm:text-sm font-bold text-white truncate">
                              {meta.shortName}
                            </span>
                          </div>
                          {containsActiveGame && !isSelectingInitialTable && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-bold shrink-0">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-1 text-[11px] text-slate-400">
                          <span className="truncate">{meta.subtitle}</span>
                          <span className="font-mono tabular-nums text-emerald-300/90 shrink-0">
                            {collectedSuitCount}/10
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Wing Section (only shows this Wing's games) */}
                {wingState && (
                  <div className="rounded-2xl bg-[#111915] border border-emerald-800/60 p-4 sm:p-5 space-y-4">
                    {/* Wing Header & Active Modifiers */}
                    <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-emerald-900/60">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`text-xl font-bold ${wingMeta.accentClass}`}>
                            {wingMeta.symbol}
                          </span>
                          <h3 className="text-base font-bold text-white">{wingMeta.name}</h3>
                          <span className="text-xs text-slate-400">· {wingMeta.subtitle}</span>
                        </div>
                        {hasPushProtection && (
                          <div className="text-[11px] text-emerald-300 font-mono tabular-nums mt-1">
                            Push Protection losses: {(wingState.lossCounter % pushInterval)} / {pushInterval}
                          </div>
                        )}
                      </div>

                      {effects && effects.quarantineRoundsLeft > 0 && effects.quarantineGameId && (
                        <span className="px-2.5 py-1 rounded-lg bg-amber-950/90 border border-amber-500/50 text-amber-200 text-[11px] font-semibold inline-flex items-center gap-1 font-mono tabular-nums">
                          <ShieldAlert size={12} />
                          Quarantined to{' '}
                          {GAME_REGISTRY[effects.quarantineGameId]?.displayName ??
                            effects.quarantineGameId}{' '}
                          ({effects.quarantineRoundsLeft} left)
                        </span>
                      )}
                    </div>

                    {/* Active Perks & Curses targeting this Wing */}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {effects.perks.length === 0 && effects.curses.length === 0 ? (
                        <span className="text-slate-400 text-[11px]">
                          No unlocked Perks or Curses applied to {wingMeta.shortName} yet.
                        </span>
                      ) : (
                        <>
                          {effects.perks.map((pId: PerkId) => (
                            <span
                              key={pId}
                              title={PERK_META[pId]?.description}
                              className="px-2.5 py-1 rounded bg-emerald-950/90 border border-emerald-500/50 text-emerald-200 text-[11px] font-semibold"
                            >
                              Perk: {PERK_META[pId]?.name ?? pId}
                            </span>
                          ))}
                          {effects.curses.map((cId: CurseId) => (
                            <span
                              key={cId}
                              title={CURSE_META[cId]?.description}
                              className="px-2.5 py-1 rounded bg-rose-950/90 border border-rose-500/50 text-rose-200 text-[11px] font-semibold"
                            >
                              Curse: {CURSE_META[cId]?.name ?? cId}
                            </span>
                          ))}
                        </>
                      )}
                    </div>

                    {/* 5 Active Tables in Selected Wing */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                      {wingState.activeGameIds.map((gameId) => {
                        const gameCfg = GAME_REGISTRY[gameId];
                        const isCurrent = gameId === activeGameId;
                        const hostedCards = runState.baseCards.filter(
                          (c) => c.hostedOnGameId === gameId,
                        );
                        const objMap = runState.gameObjectives[gameId];
                        const blockedByQuarantine =
                          activeQuarantine !== undefined &&
                          activeQuarantine.quarantineGameId !== gameId;

                        return (
                          <div
                            key={gameId}
                            className={`rounded-xl border p-3.5 space-y-2.5 ${
                              isCurrent && !isSelectingInitialTable
                                ? 'bg-[#15281d] border-amber-400/70'
                                : 'bg-[#0b120e] border-emerald-900/60'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-bold text-white">
                                    {gameCfg?.displayName ?? gameId}
                                  </span>
                                  {gameCfg && gameCfg.wing !== selectedWing && (
                                    <span className="text-[11px] text-slate-400">
                                      (Cross-Wing Table)
                                    </span>
                                  )}
                                  {isCurrent && !isSelectingInitialTable && (
                                    <span className="text-[11px] font-bold text-amber-300">
                                      · Active Table
                                    </span>
                                  )}
                                </div>
                                {objMap && (
                                  <div className="text-[11px] text-slate-300 font-mono tabular-nums mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                                    {OBJECTIVE_TYPES.map((t) => {
                                      const prog = objMap[t];
                                      const target =
                                        prog?.target > 0
                                          ? prog.target
                                          : (GAME_OBJECTIVE_TARGETS[gameId]?.[t] ?? 0);
                                      return (
                                        <span
                                          key={t}
                                          className={prog?.completed ? 'text-emerald-300 font-bold' : ''}
                                        >
                                          {t}: {prog?.current ?? 0}/{target}
                                        </span>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>

                              {onSelectGame && (!isCurrent || isSelectingInitialTable) && (
                                <button
                                  type="button"
                                  disabled={blockedByQuarantine}
                                  onClick={() => {
                                    onSelectGame(gameId);
                                    onClose();
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                                >
                                  {blockedByQuarantine ? 'Quarantined' : 'Play Table'}
                                </button>
                              )}
                            </div>

                            {/* Hosted 2 Cards (rank, suit & effect strictly hidden unless revealed/unlocked) */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {hostedCards.map((card) => {
                                const cardWing = WING_META[card.targetWing];
                                const isForeign = card.targetWing !== selectedWing;
                                const isVisible = card.isRevealed || card.isUnlocked;
                                const effect = getCardEffectDisplay(card);
                                const scoutCost = getCardScoutCost(runState, card);
                                const scoutingExhausted =
                                  runState.freeScoutsRemaining <= 0 &&
                                  runState.paidPeeksCount >= 6;
                                const canAfford = runState.bankroll >= scoutCost && !scoutingExhausted;

                                return (
                                  <div
                                    key={card.id}
                                    className="rounded-lg bg-[#141a18] border border-[#2a332e] px-2.5 py-2 flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      {isVisible ? (
                                        <>
                                          <div className="flex items-center gap-1.5 text-xs">
                                            <span className={`font-bold ${cardWing.accentClass}`}>
                                              {card.rank}
                                              {cardWing.symbol}
                                            </span>
                                            <span className="text-[11px] text-slate-300 truncate">
                                              {isForeign
                                                ? `Foreign → ${cardWing.shortName}`
                                                : `Native (${cardWing.shortName})`}
                                            </span>
                                          </div>
                                          <div
                                            className={`text-[11px] font-medium truncate mt-0.5 ${
                                              card.kind === 'perk'
                                                ? 'text-emerald-300'
                                                : 'text-rose-300'
                                            }`}
                                            title={effect.description}
                                          >
                                            {effect.name}
                                          </div>
                                        </>
                                      ) : (
                                        <>
                                          <div className="flex items-center gap-1.5 text-xs">
                                            <span className="font-bold text-slate-400">??</span>
                                            <span className="text-[11px] text-slate-400 truncate">
                                              Face-Down Card
                                            </span>
                                          </div>
                                          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                            Hidden rank, suit &amp; effect
                                          </div>
                                          {card.isPolarityRevealed && (
                                            <div
                                              className={`text-[10px] font-black mt-0.5 ${
                                                card.kind === 'curse'
                                                  ? 'text-rose-300'
                                                  : 'text-emerald-300'
                                              }`}
                                            >
                                              {card.kind === 'curse' ? 'Curse' : 'Perk'} (effect hidden)
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </div>

                                    {card.isUnlocked ? (
                                      <span className="text-[11px] font-bold text-emerald-300 inline-flex items-center gap-1 shrink-0">
                                        <CheckCircle2 size={12} /> Cleared
                                      </span>
                                    ) : card.isRevealed ? (
                                      <span className="text-[11px] text-slate-400 shrink-0">
                                        Revealed
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={!canAfford}
                                        onClick={() => onScoutCard(card.id)}
                                        className={`px-2 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                                          scoutCost === 0
                                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                                            : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                        }`}
                                      >
                                        <Eye size={11} />
                                        {scoutCost === 0 ? 'Free' : scoutCost}
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'shop' && (
              <HeistShopPanel runState={runState} onBuy={onBuyShopItem} />
            )}

            {activeTab === 'vault' && (
              <div className="space-y-4">
                {!runState.vault.isOpen ? (
                  <div className="rounded-xl bg-[#161a20] border border-amber-500/40 p-4 text-xs text-slate-300 space-y-1">
                    <div className="font-bold text-amber-300 text-sm flex items-center gap-1.5">
                      <Lock size={15} /> Vault Locked
                    </div>
                    <p>
                      Unlock at least {VAULT_UNLOCK_THRESHOLD} of 40 base cards to open the 12-card Vault (Wave Q → K → A). Current progress: {unlockedBaseCount}/{VAULT_UNLOCK_THRESHOLD}.
                    </p>
                  </div>
                ) : (
                  <div className="rounded-xl bg-[#0e2017] border border-emerald-500/50 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="text-emerald-200">
                      Vault Open · Active Wave:{' '}
                      <strong className="text-amber-300">{runState.vault.activeWave ?? 'Q'}</strong>
                    </div>
                    <div className="font-mono tabular-nums text-slate-200">
                      Equipped: {runState.vault.equippedCardIds.length}/{MAX_EQUIPPED_VAULT_CARDS}
                    </div>
                  </div>
                )}

                {VAULT_WAVES.map((waveRank) => {
                  const waveCards = runState.vault.cards.filter((c) => c.rank === waveRank);
                  const isActiveWave = runState.vault.isOpen && runState.vault.activeWave === waveRank;

                  return (
                    <div key={waveRank} className="space-y-2.5">
                      <div className="flex items-center justify-between border-b border-emerald-900/60 pb-1.5">
                        <h3 className="text-sm font-bold text-white">
                          Wave {waveRank === 'Q' ? 'Queens (Q)' : waveRank === 'K' ? 'Kings (K)' : 'Aces (A)'}
                        </h3>
                        <span className="text-xs text-slate-400">
                          {isActiveWave
                            ? 'Active Wave'
                            : waveCards.every((c) => c.isUnlocked)
                              ? 'Wave Complete'
                              : 'Locked'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {waveCards.map((vc) => {
                          const suitId = vc.id.split('_')[0] as WingId;
                          const suitMeta = WING_META[suitId] ?? WING_META.spades;
                          const archMeta = VAULT_ARCHETYPE_META[vc.archetype];
                          const target =
                            vc.target > 0
                              ? vc.target
                              : getDefaultVaultTarget(vc.rank, vc.archetype);
                          const isEquipped =
                            runState.vault.equippedCardIds.includes(vc.id) || vc.isEquipped;
                          const canToggle =
                            runState.vault.isOpen &&
                            !vc.isUnlocked &&
                            vc.rank === runState.vault.activeWave &&
                            (isEquipped ||
                              runState.vault.equippedCardIds.length < MAX_EQUIPPED_VAULT_CARDS);

                          return (
                            <div
                              key={vc.id}
                              className={`rounded-xl border p-3 space-y-2 ${
                                vc.isUnlocked
                                  ? 'bg-[#0c2416] border-emerald-500/60'
                                  : isEquipped
                                    ? 'bg-[#1a2216] border-amber-400/70'
                                    : 'bg-[#121715] border-[#29322d]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className={`text-base font-bold ${suitMeta.accentClass}`}>
                                    {vc.rank}
                                    {suitMeta.symbol}
                                  </span>
                                  <span className="text-xs font-bold text-white">
                                    {vc.archetype} · {archMeta.name}
                                  </span>
                                </div>
                                <span className="text-xs font-mono tabular-nums font-bold text-amber-300">
                                  {vc.progress}/{target}
                                </span>
                              </div>

                              <p className="text-[11px] text-slate-300">{archMeta.description}</p>

                              {vc.archetype === 'C' && vc.rollingWindowHistory.length > 0 && (
                                <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                                  Last {vc.rollingWindowHistory.length} rounds:{' '}
                                  {vc.rollingWindowHistory.filter(Boolean).length} hits
                                </div>
                              )}

                              {vc.archetype === 'B' && Object.keys(vc.perGameCounts).length > 0 && (
                                <div className="text-[11px] text-slate-400 truncate">
                                  Games cleared:{' '}
                                  {Object.entries(vc.perGameCounts)
                                    .filter(([, cnt]) => cnt > 0)
                                    .map(([gid]) => GAME_REGISTRY[gid]?.displayName ?? gid)
                                    .join(', ')}
                                </div>
                              )}

                              <div className="flex items-center justify-between pt-1">
                                {vc.isUnlocked ? (
                                  <span className="text-xs font-bold text-emerald-300 inline-flex items-center gap-1">
                                    <CheckCircle2 size={13} /> Unlocked
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={!canToggle}
                                    onClick={() => onToggleEquipVaultCard(vc.id)}
                                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors ${
                                      isEquipped
                                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                    }`}
                                  >
                                    {isEquipped ? 'Unequip' : 'Equip'}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'log' && (
              <div className="space-y-2">
                {reversedLogs.length === 0 ? (
                  <div className="rounded-xl bg-[#121715] border border-[#29322d] p-6 text-center text-xs text-slate-400">
                    No dealer log events recorded yet. Play rounds or unlock Vault cards to populate the factual log.
                  </div>
                ) : (
                  reversedLogs.map((entry, idx) => (
                    <div
                      key={`${entry.round}-${idx}`}
                      className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-start justify-between gap-3 ${
                        entry.isHighlight
                          ? 'bg-[#1a1810] border-amber-500/50 text-amber-100'
                          : 'bg-[#111614] border-[#26302b] text-slate-300'
                      }`}
                    >
                      <span className="leading-relaxed">{entry.text}</span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                        Round {entry.round}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Abandon Run all the way at the bottom */}
          <div className="pt-5 border-t border-emerald-900/70 flex flex-wrap items-center justify-between gap-3 pb-2">
            <div className="text-xs text-slate-400">
              {hasCompletedObjective
                ? 'Abandoning will end your current Heist run and discard all progress.'
                : 'No objectives completed yet — abandoning will exit immediately.'}
            </div>

            {confirmAbandon ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-rose-300">
                  Are you sure?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmAbandon(false);
                    onClose();
                    onAbandonRun();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs cursor-pointer whitespace-nowrap"
                >
                  Confirm Abandon
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAbandon(false)}
                  className="px-3.5 py-2 rounded-xl bg-[#1e2227] hover:bg-[#2a2f37] border border-[#363c45] text-slate-200 font-semibold text-xs cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAbandonClick}
                className="px-4 py-2 rounded-xl bg-[#161a22] hover:bg-rose-950/70 border border-rose-500/40 text-rose-300 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 size={14} /> Abandon Run
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
