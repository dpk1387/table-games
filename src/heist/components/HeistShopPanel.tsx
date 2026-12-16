import React, { useMemo, useState } from 'react';
import { ShoppingBag, X } from 'lucide-react';

import { GAME_REGISTRY } from '../config';
import { getGameObjectivePairs } from '../evaluators/evaluatorEngine';
import {
  SHOP_CATEGORY_LABELS,
  SHOP_ITEMS,
  canBuyShopItem,
  getShopItemCost,
  getShopUsesLeft,
  type ShopTarget,
} from '../shop';
import type {
  HeistRunState,
  ObjectiveType,
  ShopCategory,
  ShopItemId,
} from '../types';
import { WING_META, WING_ORDER } from './HeistHudBar';

const CATEGORY_ORDER: readonly ShopCategory[] = ['cards', 'board', 'shortcuts', 'other'];
const OBJECTIVE_ORDER: readonly ObjectiveType[] = ['A', 'B', 'C', 'D'];

export interface HeistShopPanelProps {
  runState: HeistRunState;
  onBuy: (itemId: ShopItemId, target?: ShopTarget) => void;
}

interface PickerState {
  itemId: ShopItemId;
  /** Pair Peek asks for a game first, then an objective. */
  gameId?: string;
}

export default function HeistShopPanel({ runState, onBuy }: HeistShopPanelProps) {
  const [picker, setPicker] = useState<PickerState | null>(null);

  const gameIds = useMemo(
    () => Object.keys(runState.gameObjectives).filter((id) => GAME_REGISTRY[id]),
    [runState.gameObjectives],
  );
  const faceDown = runState.baseCards.filter((c) => !c.isRevealed && !c.isUnlocked);
  const lockedCurses = runState.baseCards.filter(
    (c) => c.kind === 'curse' && c.isRevealed && !c.isUnlocked,
  );

  const run = (itemId: ShopItemId, target?: ShopTarget) => {
    onBuy(itemId, target);
    setPicker(null);
  };

  const renderTargets = (itemId: ShopItemId) => {
    if (itemId === 'blind_pull') {
      return faceDown.length === 0 ? (
        <EmptyNote text="Every card is already face up." />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {faceDown.map((card, index) => (
            <button
              key={card.id}
              type="button"
              onClick={() => run(itemId, { cardId: card.id })}
              className="px-2 py-1.5 rounded-lg bg-[#16281e] hover:bg-[#1e3a2a] border border-[#2a4034] text-[11px] font-bold text-slate-200 cursor-pointer"
            >
              {WING_META[card.targetWing].symbol} Face-down #{index + 1}
            </button>
          ))}
        </div>
      );
    }

    if (itemId === 'curse_reroll') {
      return lockedCurses.length === 0 ? (
        <EmptyNote text="No revealed, still-locked curse to swap." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {lockedCurses.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => run(itemId, { cardId: card.id })}
              className="px-2 py-1.5 rounded-lg bg-[#2a1418] hover:bg-[#3a1c22] border border-[#4a2430] text-[11px] font-bold text-rose-200 cursor-pointer text-left"
            >
              {String(card.rank)} of {WING_META[card.targetWing].shortName} ·{' '}
              {GAME_REGISTRY[card.hostedOnGameId]?.displayName ?? card.hostedOnGameId}
            </button>
          ))}
        </div>
      );
    }

    if (itemId === 'wing_call' || itemId === 'polarity_reveal' || itemId === 'quarantine_bailout') {
      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {WING_ORDER.map((wing) => {
            const meta = WING_META[wing];
            const quarantined = runState.wings[wing].quarantineRoundsLeft > 0;
            return (
              <button
                key={wing}
                type="button"
                disabled={itemId === 'quarantine_bailout' && !quarantined}
                onClick={() => run(itemId, { wingId: wing })}
                className="px-2 py-1.5 rounded-lg bg-[#16281e] hover:bg-[#1e3a2a] border border-[#2a4034] text-[11px] font-bold text-slate-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {meta.symbol} {meta.shortName}
                {itemId === 'quarantine_bailout' && quarantined
                  ? ` (${runState.wings[wing].quarantineRoundsLeft})`
                  : ''}
              </button>
            );
          })}
        </div>
      );
    }

    if (itemId === 'pair_peek') {
      return (
        <div className="space-y-1.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {gameIds.map((gameId) => (
              <button
                key={gameId}
                type="button"
                onClick={() => setPicker({ itemId, gameId })}
                className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                  picker?.gameId === gameId
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-[#16281e] hover:bg-[#1e3a2a] border-[#2a4034] text-slate-200'
                }`}
              >
                {GAME_REGISTRY[gameId].displayName}
              </button>
            ))}
          </div>
          {picker?.gameId && (
            <div className="grid grid-cols-4 gap-1.5">
              {OBJECTIVE_ORDER.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => run(itemId, { gameId: picker.gameId, objectiveType: type })}
                  className="px-2 py-1.5 rounded-lg bg-[#1c2a3a] hover:bg-[#243a50] border border-[#2f4a63] text-[11px] font-bold text-sky-200 cursor-pointer"
                >
                  Objective {type}
                </button>
              ))}
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {gameIds.map((gameId) => {
          const alreadyRevealed =
            itemId === 'pair_reveal' && runState.shop.revealedPairGameIds.includes(gameId);
          return (
            <button
              key={gameId}
              type="button"
              disabled={alreadyRevealed}
              onClick={() => run(itemId, { gameId })}
              className="px-2 py-1.5 rounded-lg bg-[#16281e] hover:bg-[#1e3a2a] border border-[#2a4034] text-[11px] font-bold text-slate-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {GAME_REGISTRY[gameId].displayName}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-500/40 bg-[#161f1a] px-4 py-3 flex items-start gap-3">
        <ShoppingBag size={18} className="text-amber-300 shrink-0 mt-0.5" />
        <div>
          <div className="text-sm font-black text-amber-200">Backroom Shop</div>
          <div className="text-[11px] text-slate-400">
            Spend chips for information and shortcuts. Your bankroll: {runState.bankroll}. Items you can't afford are greyed out as a preview with the shortfall shown.
          </div>
        </div>
      </div>

      {CATEGORY_ORDER.map((category) => {
        const items = SHOP_ITEMS.filter((item) => item.category === category);
        if (items.length === 0) return null;
        return (
          <div key={category} className="space-y-2">
            <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              {SHOP_CATEGORY_LABELS[category]}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
              {items.map((item) => {
                const cost = getShopItemCost(runState, item.id);
                const usesLeft = getShopUsesLeft(runState, item.id);
                const check = canBuyShopItem(runState, item.id);
                const isPickerOpen = picker?.itemId === item.id;
                const shortfall = !check.ok && check.reason === 'Not enough chips.' ? cost - runState.bankroll : 0;
                const pairings =
                  item.id === 'pair_reveal' &&
                  runState.shop.revealedPairGameIds.length > 0
                    ? runState.shop.revealedPairGameIds
                        .filter((id) => runState.gameObjectives[id])
                        .map((id) => ({
                          gameId: id,
                          pairs: getGameObjectivePairs(runState, id),
                        }))
                    : [];

                return (
                  <div
                    key={item.id}
                    className={`rounded-lg bg-[#141a18] border border-[#2a332e] px-3 py-2.5 space-y-1.5 ${!check.ok && shortfall > 0 ? 'opacity-55' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-bold text-slate-100">{item.name}</div>
                      <div className="text-[11px] font-mono font-black text-amber-300 shrink-0">
                        {cost}
                        {Number.isFinite(usesLeft) ? (
                          <span className="text-slate-500 font-sans font-normal">
                            {' '}
                            · {usesLeft} left
                          </span>
                        ) : null}
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-400">{item.description}</div>
                    {!check.ok && !isPickerOpen ? (
                      <div className="text-[11px] text-rose-300 font-bold">
                        {check.reason}
                        {shortfall > 0 ? ` You are ${shortfall.toLocaleString('en-US')} short — preview only until your bankroll covers it.` : ''}
                      </div>
                    ) : null}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!check.ok}
                        onClick={() => {
                          if (item.target === 'none') {
                            run(item.id);
                            return;
                          }
                          setPicker(isPickerOpen ? null : { itemId: item.id });
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-black cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {item.target === 'none' ? 'Open' : isPickerOpen ? 'Choose target' : 'Buy'}
                      </button>
                      {isPickerOpen && (
                        <button
                          type="button"
                          onClick={() => setPicker(null)}
                          className="px-2 py-1 rounded-lg bg-[#1e2a23] hover:bg-[#26362c] text-slate-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X size={11} /> Cancel
                        </button>
                      )}
                    </div>
                    {isPickerOpen && <div className="pt-1">{renderTargets(item.id)}</div>}
                    {pairings.length > 0 && (
                      <div className="pt-1 space-y-0.5">
                        {pairings.map(({ gameId, pairs }) => (
                          <div key={gameId} className="text-[11px] text-slate-300">
                            <span className="font-bold">
                              {GAME_REGISTRY[gameId].displayName}:
                            </span>{' '}
                            {pairs.map((pair) => pair.join('+')).join(' / ')}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function EmptyNote({ text }: { text: string }) {
  return <div className="text-[11px] text-slate-500 italic">{text}</div>;
}
