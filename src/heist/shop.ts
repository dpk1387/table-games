import { GAME_REGISTRY, MAX_BANKROLL, MAX_PAID_SCOUTS, getScoutCost } from './config';
import {
  applyObjectiveCardUnlocks,
  appendDealerLogs,
  getTotalRoundsPlayed,
} from './evaluators/evaluatorEngine';
import type {
  BaseDeckCard,
  HeistRunState,
  ObjectiveType,
  ShopCategory,
  ShopItemId,
  WingId,
} from './types';

export const WINGS: readonly WingId[] = ['spades', 'hearts', 'clubs', 'diamonds'];

export type ShopTargetKind = 'none' | 'card' | 'wing' | 'curse' | 'game' | 'objective';

export interface ShopTarget {
  cardId?: string;
  wingId?: WingId;
  gameId?: string;
  objectiveType?: ObjectiveType;
}

export interface ShopItemDef {
  id: ShopItemId;
  name: string;
  category: ShopCategory;
  /** Fixed price; randomised items price themselves from the scout ladder. */
  cost?: number;
  maxPerRun?: number;
  requiresVault?: boolean;
  target: ShopTargetKind;
  description: string;
}

export const SHOP_CATEGORY_LABELS: Record<ShopCategory, string> = {
  cards: 'Cards',
  board: 'Board Manipulation',
  shortcuts: 'Shortcuts',
  other: 'Other',
};

export const SHOP_ITEMS: readonly ShopItemDef[] = [
  {
    id: 'blind_pull',
    name: 'Blind Pull',
    category: 'cards',
    target: 'card',
    description:
      'Reveal any face-down card: its rank, suit and the game it is hosted on. Priced at 50% of your next scout, rounded to the nearest 25.',
  },
  {
    id: 'wing_call',
    name: 'Wing Call',
    category: 'cards',
    target: 'wing',
    description:
      'Name a Wing and one random face-down card from it is revealed (it may be a foreign card). Priced at 75% of your next scout, rounded to the nearest 25.',
  },
  {
    id: 'polarity_reveal',
    name: 'Polarity Reveal',
    category: 'cards',
    cost: 500,
    maxPerRun: 2,
    target: 'wing',
    description:
      'Name a Wing: every face-down card there now shows whether it is a perk or a curse, without showing its effect.',
  },
  {
    id: 'curse_reroll',
    name: 'Curse Reroll',
    category: 'board',
    cost: 500,
    maxPerRun: 2,
    target: 'curse',
    description:
      'Pick a revealed, still-locked curse. It swaps games with a random face-down card: the new card is revealed, the curse goes back face down.',
  },
  {
    id: 'pair_reveal',
    name: 'Pair Reveal',
    category: 'board',
    cost: 250,
    maxPerRun: 3,
    target: 'game',
    description: "Reveal one table's objective pairings (which card needs which two objectives).",
  },
  {
    id: 'target_trim',
    name: 'Target Trim',
    category: 'shortcuts',
    cost: 700,
    maxPerRun: 2,
    target: 'game',
    description:
      'Shave 25% of the full target off all four objectives at one game (25% of the total, not of what is left).',
  },
  {
    id: 'quarantine_bailout',
    name: 'Quarantine Bailout',
    category: 'shortcuts',
    cost: 850,
    maxPerRun: 2,
    target: 'wing',
    description: 'Cut 25 rounds off an active Wing quarantine timer.',
  },
  {
    id: 'pair_peek',
    name: 'Pair Peek',
    category: 'shortcuts',
    cost: 400,
    maxPerRun: 2,
    target: 'objective',
    description:
      'Choose an objective. That objective is no longer needed to claim the card it was paired with.',
  },
  {
    id: 'mystery_vault',
    name: 'Mystery Vault Envelope',
    category: 'other',
    cost: 600,
    maxPerRun: 2,
    requiresVault: true,
    target: 'none',
    description:
      'Only while the Vault is open. 40%: +2 progress on all equipped Vault cards. 25%: 950 chips. 33%: nothing. 2%: 200 rounds of quarantine on the next game you enter.',
  },
];

export const SHOP_ITEM_BY_ID: Readonly<Record<ShopItemId, ShopItemDef>> =
  Object.fromEntries(SHOP_ITEMS.map((item) => [item.id, item])) as Record<
    ShopItemId,
    ShopItemDef
  >;

function roundToNearest25(value: number): number {
  return Math.max(25, Math.round(value / 25) * 25);
}

/** Price of an item right now; the two card pulls scale with the scout ladder. */
export function getShopItemCost(state: HeistRunState, itemId: ShopItemId): number {
  const def = SHOP_ITEM_BY_ID[itemId];
  if (def.cost != null) return def.cost;
  const paid = Math.min(state.paidPeeksCount, MAX_PAID_SCOUTS - 1);
  const nextScout = getScoutCost(paid);
  if (itemId === 'blind_pull') return roundToNearest25(nextScout * 0.5);
  if (itemId === 'wing_call') return roundToNearest25(nextScout * 0.75);
  return nextScout;
}

export function getShopUsesLeft(state: HeistRunState, itemId: ShopItemId): number {
  const def = SHOP_ITEM_BY_ID[itemId];
  if (def.maxPerRun == null) return Number.POSITIVE_INFINITY;
  return Math.max(0, def.maxPerRun - (state.shop.purchases[itemId] ?? 0));
}

export function canBuyShopItem(
  state: HeistRunState,
  itemId: ShopItemId,
): { ok: boolean; reason?: string } {
  const def = SHOP_ITEM_BY_ID[itemId];
  if (def.requiresVault && !state.vault.isOpen) {
    return { ok: false, reason: 'The Vault is still locked.' };
  }
  if (getShopUsesLeft(state, itemId) <= 0) {
    return { ok: false, reason: 'No uses left this run.' };
  }
  if (state.bankroll < getShopItemCost(state, itemId)) {
    return { ok: false, reason: 'Not enough chips.' };
  }
  return { ok: true };
}

export interface ShopPurchaseResult {
  state: HeistRunState;
  messages: string[];
}

function applyPurchase(
  state: HeistRunState,
  itemId: ShopItemId,
  patch: Partial<HeistRunState>,
): HeistRunState {
  return {
    ...state,
    ...patch,
    bankroll: Math.max(0, (patch.bankroll ?? state.bankroll) - getShopItemCost(state, itemId)),
    shop: {
      ...(patch.shop ?? state.shop),
      purchases: {
        ...(patch.shop?.purchases ?? state.shop.purchases),
        [itemId]: (state.shop.purchases[itemId] ?? 0) + 1,
      },
    },
  };
}

function withLog(state: HeistRunState, messages: string[]): HeistRunState {
  return {
    ...state,
    dealerLog: appendDealerLogs(state.dealerLog, getTotalRoundsPlayed(state), messages, false),
  };
}

function pickRandom<T>(items: readonly T[]): T | null {
  if (items.length === 0) return null;
  return items[Math.floor(Math.random() * items.length)];
}

function faceDownCards(state: HeistRunState): BaseDeckCard[] {
  return state.baseCards.filter((c) => !c.isRevealed && !c.isUnlocked);
}

function gameName(gameId: string): string {
  return GAME_REGISTRY[gameId]?.displayName ?? gameId;
}

function trimObjectives(
  state: HeistRunState,
  gameId: string,
): HeistRunState['gameObjectives'] {
  const objectives = state.gameObjectives[gameId];
  if (!objectives) return state.gameObjectives;
  const next = { ...objectives };
  for (const type of ['A', 'B', 'C', 'D'] as ObjectiveType[]) {
    const prog = objectives[type];
    if (!prog) continue;
    const increment = Math.ceil(prog.target * 0.25);
    const current = Math.min(prog.target, prog.current + increment);
    next[type] = { ...prog, current, completed: prog.completed || current >= prog.target };
  }
  return { ...state.gameObjectives, [gameId]: next };
}

/** +2 progress ticks on every equipped Vault card. */
function tickEquippedVaultCards(state: HeistRunState): {
  state: HeistRunState;
  unlocked: string[];
} {
  const unlocked: string[] = [];
  const cards = state.vault.cards.map((card) => {
    const equipped =
      state.vault.equippedCardIds.includes(card.id) || card.isEquipped;
    if (!equipped || card.isUnlocked || card.completed) return card;
    const target = card.target > 0 ? card.target : 1;
    const progress = Math.min(target, card.progress + 2);
    const completed = progress >= target;
    if (completed) unlocked.push(card.id);
    return { ...card, progress, completed, isUnlocked: completed, isEquipped: completed ? false : card.isEquipped };
  });
  const unlockedSet = new Set(unlocked);
  return {
    state: {
      ...state,
      vault: {
        ...state.vault,
        cards,
        equippedCardIds: state.vault.equippedCardIds.filter((id) => !unlockedSet.has(id)),
      },
    },
    unlocked,
  };
}

/**
 * Buys one Shop item. Invalid targets or an unaffordable item return the run untouched.
 */
export function buyShopItem(
  state: HeistRunState,
  itemId: ShopItemId,
  target: ShopTarget = {},
): ShopPurchaseResult {
  const check = canBuyShopItem(state, itemId);
  if (!check.ok) return { state, messages: [] };

  switch (itemId) {
    case 'blind_pull': {
      const card = state.baseCards.find((c) => c.id === target.cardId);
      if (!card || card.isRevealed || card.isUnlocked) return { state, messages: [] };
      const next = applyPurchase(state, itemId, {
        baseCards: state.baseCards.map((c) =>
          c.id === card.id ? { ...c, isRevealed: true, isPolarityRevealed: false } : c,
        ),
      });
      const rank = String(card.rank);
      return {
        state: withLog(next, [
          `Blind Pull: ${rank} of ${card.targetWing} hosted on ${gameName(card.hostedOnGameId)}.`,
        ]),
        messages: [`Revealed ${rank} of ${card.targetWing} (${gameName(card.hostedOnGameId)}).`],
      };
    }
    case 'wing_call': {
      const wing = target.wingId;
      if (!wing) return { state, messages: [] };
      const card = pickRandom(faceDownCards(state).filter((c) => c.targetWing === wing));
      if (!card) return { state, messages: [] };
      const next = applyPurchase(state, itemId, {
        baseCards: state.baseCards.map((c) =>
          c.id === card.id ? { ...c, isRevealed: true, isPolarityRevealed: false } : c,
        ),
      });
      return {
        state: withLog(next, [
          `Wing Call: a ${String(card.rank)} from ${wing} surfaced on ${gameName(card.hostedOnGameId)}.`,
        ]),
        messages: [`Revealed ${String(card.rank)} hosted on ${gameName(card.hostedOnGameId)}.`],
      };
    }
    case 'polarity_reveal': {
      const wing = target.wingId;
      if (!wing) return { state, messages: [] };
      // A wing's face-down cards are everything the drawer shows under that wing:
// native cards targeting it plus foreign cards hosted on its tables.
      const affected = faceDownCards(state).filter(
        (c) => c.targetWing === wing || GAME_REGISTRY[c.hostedOnGameId]?.wing === wing,
      );
      if (affected.length === 0) return { state, messages: [] };
      const ids = new Set(affected.map((c) => c.id));
      const next = applyPurchase(state, itemId, {
        baseCards: state.baseCards.map((c) =>
          ids.has(c.id) ? { ...c, isPolarityRevealed: true } : c,
        ),
      });
      return {
        state: withLog(next, [
          `Polarity Reveal: ${affected.length} face-down card(s) in ${wing} marked as perk or curse.`,
        ]),
        messages: [`${affected.length} card(s) in ${wing} now show perk/curse.`],
      };
    }
    case 'curse_reroll': {
      const curse = state.baseCards.find((c) => c.id === target.cardId);
      if (!curse || curse.kind !== 'curse' || !curse.isRevealed || curse.isUnlocked) {
        return { state, messages: [] };
      }
      const other = pickRandom(faceDownCards(state));
      if (!other) return { state, messages: [] };
      const swapped = state.baseCards.map((c) => {
        if (c.id === curse.id) {
          return {
            ...c,
            hostedOnGameId: other.hostedOnGameId,
            isRevealed: false,
            isPolarityRevealed: false,
          };
        }
        if (c.id === other.id) {
          return { ...c, hostedOnGameId: curse.hostedOnGameId, isRevealed: true };
        }
        return c;
      });
      let next = applyPurchase(state, itemId, { baseCards: swapped });
      next = applyObjectiveCardUnlocks(next, curse.hostedOnGameId);
      next = applyObjectiveCardUnlocks(next, other.hostedOnGameId);
      return {
        state: withLog(next, [
          `Curse Reroll: a ${String(other.rank)} from ${gameName(other.hostedOnGameId)} moved to ${gameName(curse.hostedOnGameId)}; the curse slipped face down.`,
        ]),
        messages: [`Revealed ${String(other.rank)} of ${other.targetWing}.`],
      };
    }
    case 'pair_reveal': {
      const gameId = target.gameId;
      if (!gameId || !state.gameObjectives[gameId]) return { state, messages: [] };
      if (state.shop.revealedPairGameIds.includes(gameId)) return { state, messages: [] };
      const next = applyPurchase(state, itemId, {
        shop: {
          ...state.shop,
          revealedPairGameIds: [...state.shop.revealedPairGameIds, gameId],
        },
      });
      return {
        state: withLog(next, [`Pair Reveal: ${gameName(gameId)} pairings are now visible.`]),
        messages: [`Pairings for ${gameName(gameId)} revealed.`],
      };
    }
    case 'target_trim': {
      const gameId = target.gameId;
      if (!gameId || !state.gameObjectives[gameId]) return { state, messages: [] };
      let next = applyPurchase(state, itemId, {
        gameObjectives: trimObjectives(state, gameId),
      });
      next = applyObjectiveCardUnlocks(next, gameId);
      return {
        state: withLog(next, [`Target Trim: all four ${gameName(gameId)} targets eased by 25%.`]),
        messages: [`${gameName(gameId)} targets trimmed.`],
      };
    }
    case 'quarantine_bailout': {
      const wing = target.wingId;
      const wingState = wing ? state.wings[wing] : null;
      if (!wing || !wingState || !wingState.quarantineGameId || wingState.quarantineRoundsLeft <= 0) {
        return { state, messages: [] };
      }
      const left = Math.max(0, wingState.quarantineRoundsLeft - 25);
      const next = applyPurchase(state, itemId, {
        wings: {
          ...state.wings,
          [wing]: {
            ...wingState,
            quarantineRoundsLeft: left,
            quarantineGameId: left === 0 ? null : wingState.quarantineGameId,
          },
        },
      });
      return {
        state: withLog(next, [
          `Quarantine Bailout: ${wing} quarantine down to ${left} round(s).`,
        ]),
        messages: [`${left} quarantine round(s) left in ${wing}.`],
      };
    }
    case 'pair_peek': {
      const gameId = target.gameId;
      const type = target.objectiveType;
      if (!gameId || !type || !state.gameObjectives[gameId]?.[type]) {
        return { state, messages: [] };
      }
      const already = state.shop.pairPeekExempt.some(
        (e) => e.gameId === gameId && e.type === type,
      );
      if (already) return { state, messages: [] };
      let next = applyPurchase(state, itemId, {
        shop: {
          ...state.shop,
          pairPeekExempt: [...state.shop.pairPeekExempt, { gameId, type }],
        },
      });
      next = applyObjectiveCardUnlocks(next, gameId);
      return {
        state: withLog(next, [
          `Pair Peek: ${gameName(gameId)} objective ${type} no longer gates its card.`,
        ]),
        messages: [`Objective ${type} exempted at ${gameName(gameId)}.`],
      };
    }
    case 'mystery_vault': {
      if (!state.vault.isOpen) return { state, messages: [] };
      const roll = Math.random();
      if (roll < 0.4) {
        const ticked = tickEquippedVaultCards(state);
        const next = applyPurchase(state, itemId, {
          vault: ticked.state.vault,
        });
        return {
          state: withLog(next, [
            `Mystery Envelope: +2 progress on ${ticked.unlocked.length > 0 ? `${ticked.unlocked.length} newly unlocked and every other equipped` : 'every equipped'} Vault card.`,
          ]),
          messages: ['+2 progress on all equipped Vault cards.'],
        };
      }
      if (roll < 0.65) {
        const next = applyPurchase(state, itemId, {
          bankroll: Math.min(MAX_BANKROLL, state.bankroll + 950),
        });
        return {
          state: withLog(next, ['Mystery Envelope: 950 chips.']),
          messages: ['950 chips.'],
        };
      }
      if (roll < 0.98) {
        const next = applyPurchase(state, itemId, {});
        return {
          state: withLog(next, ['Mystery Envelope: empty.']),
          messages: ['The envelope was empty.'],
        };
      }
      const next = applyPurchase(state, itemId, {
        shop: { ...state.shop, pendingQuarantineRounds: 200 },
      });
      return {
        state: withLog(next, [
          'Mystery Envelope: a 200-round quarantine lands on the next game you enter.',
        ]),
        messages: ['200-round quarantine on the next game you enter.'],
      };
    }
    default:
      return { state, messages: [] };
  }
}

