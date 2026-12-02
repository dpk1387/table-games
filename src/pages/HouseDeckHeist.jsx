import { useMemo, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HEIST_ALL_CARDS,
  HEIST_GAME_COUNT,
  HEIST_PEEK_COST,
  HEIST_TOTAL_ROUNDS_TARGET,
  HEIST_VAULT_UNLOCK_AT,
  HEIST_WINGS,
  autoCompleteHeistObjective,
  countUnlockedGameCards,
  createHeistRun,
  getHeistCard,
  getHeistEffects,
  heistCardForSlot,
  heistEffectForCard,
  heistGame,
  heistGameProgress,
  heistGames,
  heistLimitsForGame,
  heistUnlockedByWing,
  isHeistObjectiveComplete,
  peekHeistCard,
  syncHeistVault,
} from '../lib/casino/houseDeckHeist.js';
import {
  clearHeistRun,
  getHeistBest,
  getHeistRun,
  recordHeistFinished,
  setHeistRun,
  subscribeHeist,
  updateHeistRun,
} from '../lib/casino/heistStore.js';
import { UTH_TRASH_HANDS } from '../lib/casino/houseDeckHeistObjectives.js';

const WING_ORDER = ['spades', 'hearts', 'clubs', 'diamonds'];

const SUIT_TEXT = { '♠': 'text-slate-100', '♥': 'text-rose-400', '♣': 'text-emerald-300', '♦': 'text-sky-300' };

function formatUnits(value) {
  const rounded = Math.round((value || 0) * 100) / 100;
  return rounded.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function gameForCard(run, cardId) {
  if (!run || !cardId) return null;
  return heistGames(run).find((game) => {
    const g = run.games[game.key];
    return g && (g.perkCardId === cardId || g.curseCardId === cardId);
  }) || null;
}

function ProgressBar({ value, target, color = 'emerald' }) {
  const pct = target ? Math.min(100, Math.round((value / target) * 100)) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color === 'emerald' ? '#34d399' : color === 'rose' ? '#fb7185' : '#fbbf24' }} />
    </div>
  );
}

function CardTile({ card, run, revealed, peekable, onPeek, compact = false }) {
  if (!card) return null;
  const game = gameForCard(run, card.id);
  const unlocked = run?.unlocked?.includes(card.id);
  const backColor = card.kind === 'curse' ? 'bg-rose-950/70' : card.kind === 'vault' ? 'bg-gradient-to-br from-amber-500/20 to-slate-900 ring-amber-400/40' : 'bg-sky-950/70';
  const locked = !revealed;
  return (
    <div
      className={`relative flex flex-col justify-between rounded-lg border p-2 ${compact ? 'h-20' : 'h-28'} ${
        locked ? `${backColor} border-white/10` : 'border-white/20 bg-slate-900/80'
      } ${unlocked ? 'ring-1 ring-emerald-400/60' : ''}`}
    >
      {locked ? (
        <div className="flex h-full flex-col items-center justify-center gap-1">
          <span className={`text-2xl ${SUIT_TEXT[card.suit]}`}>{card.suit}</span>
          <span className="text-[10px] uppercase tracking-wide text-white/50">{card.kind === 'curse' ? 'Curse' : card.kind === 'perk' ? 'Perk' : 'Vault'}</span>
          {peekable && (
            <button
              type="button"
              onClick={onPeek}
              className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white/80 hover:bg-white/20"
              title={`Peek for ${HEIST_PEEK_COST} units`}
            >
              Peek {HEIST_PEEK_COST}
            </button>
          )}
        </div>
      ) : (
        <div className="flex h-full flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className={`text-lg font-bold leading-none ${SUIT_TEXT[card.suit]}`}>
              {card.rank}
              {card.suit}
            </span>
            {unlocked && <span className="text-[9px] font-bold uppercase text-emerald-300">Unlocked</span>}
          </div>
          <div className="text-[10px] leading-tight text-white/70">
            {card.kind === 'vault' ? 'Vault Boss' : card.kind === 'perk' ? 'Perk' : 'Curse'}
            {game && <span className="block text-white/40">{game.short}</span>}
          </div>
        </div>
      )}
    </div>
  );
}

function LimitPill({ label, value }) {
  return (
    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-white/80">
      {label}: <strong className="text-white">{value}</strong>
    </span>
  );
}

function UthTrashGrid() {
  return (
    <div className="mt-1.5 grid grid-cols-10 gap-1">
      {UTH_TRASH_HANDS.map((hand) => (
        <span
          key={hand}
          className="rounded bg-white/10 px-1 py-0.5 text-center font-mono text-[10px] font-bold text-white/70"
        >
          {hand}
        </span>
      ))}
    </div>
  );
}

function ObjectiveLine({ label, objective, tone, trashGrid = false }) {
  if (!objective) return null;
  return (
    <div className="mt-2">
      <div className="flex items-start justify-between gap-2 text-[11px]">
        <span className="min-w-0 text-white/80">
          <span className={`mr-1 font-black ${objective.complete ? 'text-emerald-300' : tone}`}>Objective {label}</span>
          {objective.text}
        </span>
        <span className={`shrink-0 font-mono text-[10px] ${objective.complete ? 'text-emerald-300' : 'text-white/50'}`}>
          {objective.value} / {objective.target}
        </span>
      </div>
      <div className="mt-1">
        <ProgressBar value={objective.value} target={objective.target} color={objective.complete ? 'emerald' : 'amber'} />
      </div>
      {trashGrid && <UthTrashGrid />}
    </div>
  );
}

function SlotBlock({ run, game, slot, onPlay }) {
  const progress = heistGameProgress(run, game.key);
  const card = heistCardForSlot(run, game.key, slot);
  if (!progress || !card) return null;
  const block = progress.slots[slot];
  const g = run.games[game.key];
  const faceUp = g.faceUp === slot || g.peeked?.[slot] || g.unlocked?.[slot];
  const opened = block.opened;
  return (
    <div className={`rounded-xl border p-3 ${opened ? 'border-emerald-400/40 bg-emerald-500/5' : 'border-white/10 bg-white/5'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-amber-300">
              Card Slot {slot === 'a' ? 1 : 2}
            </span>
            <span className="text-[10px] text-white/50">
              {slot === 'a' ? 'Complete A + B to unlock' : 'Complete C to unlock'}
            </span>
            <span className="text-[10px] text-white/70">
              {faceUp ? card.id : `${card.kind === 'curse' ? 'Red' : 'Blue'} back · ${card.suit}`}
            </span>
          </div>
        </div>
        {onPlay && (
          <button
            type="button"
            onClick={() => onPlay(game.key)}
            className="shrink-0 rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-900 hover:bg-amber-300"
          >
            {opened ? 'Play' : 'Work on it'}
          </button>
        )}
      </div>
      {block.objectives.map((key) => (
        <ObjectiveLine
          key={key}
          label={key.toUpperCase()}
          objective={progress.objectives[key]}
          tone="text-amber-300"
          trashGrid={game.key === 'ultimateth' && key === 'c'}
        />
      ))}
      {opened && <div className="mt-2 text-[10px] font-bold uppercase text-emerald-300">Card unlocked</div>}
    </div>
  );
}

function WingPanel({ run, wingKey, onPlay }) {
  const wing = HEIST_WINGS[wingKey];
  const games = useMemo(() => heistGames(run).filter((game) => game.wing === wingKey), [run, wingKey]);
  // The wing holds the two cards of every game dealt into it.
  const cards = useMemo(
    () => games.flatMap((game) => ['a', 'b'].map((slot) => heistCardForSlot(run, game.key, slot))).filter(Boolean),
    [run, games],
  );;
  const effects = useMemo(() => {
    const active = [];
    for (const game of games) {
      for (const slot of ['a', 'b']) {
        const g = run.games[game.key];
        const card = heistCardForSlot(run, game.key, slot);
        if (!card) continue;
        if (g.unlocked?.[slot]) active.push(card);
      }
    }
    return active;
  }, [run, games]);
  return (
    <section className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-white">
          <span className={SUIT_TEXT[wing.suit]}>{wing.suit}</span> {wing.label}
        </h2>
        <span className="text-xs text-white/50">{heistUnlockedByWing(run)[wingKey]} / {cards.length} wing cards</span>
      </div>
      <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-11">
        {cards.map((card) => {
          const game = gameForCard(run, card.id);
          const slot = game ? (run.games[game.key].perkCardId === card.id ? (run.games[game.key].aIsPerk ? 'a' : 'b') : run.games[game.key].aIsPerk ? 'b' : 'a') : null;
          const g = game ? run.games[game.key] : null;
          const revealed = run.unlocked.includes(card.id) || (g && slot && (g.faceUp === slot || g.peeked?.[slot]));
          const peekable = Boolean(g && slot && !revealed && !g.unlocked?.[slot]);
          return (
            <CardTile
              key={card.id}
              card={card}
              run={run}
              revealed={revealed}
              peekable={peekable}
              onPeek={() => handlePeek(game.key, slot)}
              compact
            />
          );
        })}
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        {games.map((game) => (
          <div key={game.key} className="rounded-xl border border-white/10 bg-black/20 p-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-white">{game.name}</h3>
              <button type="button" onClick={() => onPlay(game.key)} className="rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white/80 hover:bg-white/20">
                Open
              </button>
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              <LimitPill label="Min" value={heistLimitsForGame(run, game.key).minMain} />
              <LimitPill label="Max" value={heistLimitsForGame(run, game.key).maxMain} />
              <LimitPill label="Side cap" value={heistLimitsForGame(run, game.key).sideCap} />
            </div>
            <div className="mt-2 space-y-2">
              <SlotBlock run={run} game={game} slot="a" />
              <SlotBlock run={run} game={game} slot="b" />
            </div>
          </div>
        ))}
      </div>
      {effects.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {effects.map((card) => (
            <span key={card.id} className={`rounded-full px-2 py-0.5 text-[10px] ${card.kind === 'curse' ? 'bg-rose-500/20 text-rose-200' : 'bg-sky-500/20 text-sky-200'}`} title={heistEffectForCard(card, run)}>
              {card.id} · {card.kind === 'curse' ? 'Curse' : 'Perk'}
            </span>
          ))}
        </div>
      )}
    </section>
  );

  function handlePeek(gameKey, slot) {
    if (!gameKey || !slot) return;
    const result = peekHeistCard(run, gameKey, slot);
    if (result.ok) {
      setHeistRun(syncHeistVault(result.run));
    }
  }
}

export default function HouseDeckHeist() {
  const run = useSyncExternalStore(subscribeHeist, getHeistRun, getHeistRun);
  const best = getHeistBest();
  const navigate = useNavigate();
  const [wing, setWing] = useState('spades');
  const [perkTarget, setPerkTarget] = useState('');
  const finishedRef = useState(() => ({ done: false }))[0];

  const gameCards = run ? countUnlockedGameCards(run) : 0;
  const vaultCards = run ? run.unlocked.filter((id) => getHeistCard(id)?.kind === 'vault').length : 0;

  if (!run) {
    return (
      <div className="min-h-screen bg-slate-950 text-white">
        <div className="mx-auto max-w-4xl px-4 py-10">
          <Link to="/" className="text-xs text-white/50 hover:text-white">← Back to lobby</Link>
          <h1 className="mt-3 text-4xl font-black tracking-tight text-amber-300">The House Deck Heist</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/70">
            The endgame challenge. One run, {HEIST_GAME_COUNT} games drawn at random, one 2,500 unit bankroll. Every game hides a Perk card and a Curse card —
            win objectives to turn them face up and assemble all 52 cards before the house takes everything.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <div className="text-2xl font-bold text-white">2,500</div>
              <div className="text-xs uppercase tracking-wide text-white/50">Starting units</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <div className="text-2xl font-bold text-white">52</div>
              <div className="text-xs uppercase tracking-wide text-white/50">Cards to collect</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <div className="text-2xl font-bold text-white">~{Math.round(HEIST_TOTAL_ROUNDS_TARGET / 1000)}k</div>
              <div className="text-xs uppercase tracking-wide text-white/50">Rounds of endurance</div>
            </div>
          </div>
          <ul className="mt-6 space-y-2 text-sm text-white/70">
            <li>• 42 game cards: a Perk (blue) and a Curse (red) in each of the {HEIST_GAME_COUNT} games, with a different wing each run.</li>
            <li>• 10 Vault boss cards reveal once 38 game cards are unlocked.</li>
            <li>• Autoplay is disabled — every round is played by hand.</li>
            <li>• Bankroll hits zero and the run is over. Best progress is kept as cards collected.</li>
          </ul>
          <button
            type="button"
            onClick={() => {
              setHeistRun(createHeistRun());
              setWing('spades');
            }}
            className="mt-8 rounded-xl bg-amber-400 px-6 py-3 text-sm font-black uppercase tracking-wide text-slate-900 hover:bg-amber-300"
          >
            Start a new run
          </button>
          {best.runs > 0 && (
            <p className="mt-3 text-xs text-white/50">
              Best run: {best.bestCards} / 52 cards · {best.bestRound} rounds · {best.wins} completed heist{best.wins === 1 ? '' : 's'}
            </p>
          )}
        </div>
      </div>
    );
  }

  const play = (gameKey) => navigate(`/casino?heist=${gameKey}`);
  const startNewRun = () => {
    clearHeistRun();
    finishedRef.done = false;
    setHeistRun(createHeistRun());
  };

  if (run.status !== 'active') {
    if (!finishedRef.done) {
      finishedRef.done = true;
      recordHeistFinished(run);
    }
    return (
      <div className="min-h-screen bg-slate-950 text-white">
        <div className="mx-auto max-w-3xl px-4 py-12">
          <Link to="/" className="text-xs text-white/50 hover:text-white">← Back to lobby</Link>
          <h1 className={`mt-3 text-4xl font-black ${run.status === 'won' ? 'text-amber-300' : 'text-rose-400'}`}>
            {run.status === 'won' ? 'The deck is yours.' : 'The house collected.'}
          </h1>
          <p className="mt-2 text-sm text-white/70">
            {run.status === 'won'
              ? 'All 52 cards unlocked. You walked out with the entire deck.'
              : `The bankroll hit zero after ${run.rounds.toLocaleString()} rounds.`}
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <Stat label="Cards collected" value={`${run.bestCards || gameCards} / 52`} />
            <Stat label="Rounds played" value={run.rounds.toLocaleString()} />
            <Stat label="Best bankroll" value={formatUnits(Math.max(run.bankroll, run.startingBankroll))} />
          </div>
          <button type="button" onClick={startNewRun} className="mt-8 rounded-xl bg-amber-400 px-6 py-3 text-sm font-black uppercase tracking-wide text-slate-900 hover:bg-amber-300">
            Start a new run
          </button>
        </div>
      </div>
    );
  }

  const incompleteObjectives = [];
  for (const game of heistGames(run)) {
    for (const key of ['a', 'b', 'c']) {
      if (!isHeistObjectiveComplete(run, game.key, key)) {
        incompleteObjectives.push({ key: `${game.key}:${key}`, label: `${game.name} — Objective ${key.toUpperCase()}` });
      }
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 pb-16 text-white">
      <div className="sticky top-0 z-20 border-b border-white/10 bg-slate-950/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div>
            <Link to="/" className="text-[11px] text-white/40 hover:text-white">← Lobby</Link>
            <h1 className="text-xl font-black text-amber-300">The House Deck Heist</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div>
              <div className="text-white/40">Bankroll</div>
              <div className="text-base font-bold text-emerald-300">{formatUnits(run.bankroll)} units</div>
            </div>
            <div>
              <div className="text-white/40">Cards</div>
              <div className="text-base font-bold">{gameCards} / 42 <span className="text-white/40">+ {vaultCards}/10 vault</span></div>
            </div>
            <div>
              <div className="text-white/40">Rounds</div>
              <div className="text-base font-bold">{run.rounds.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-white/40">Peek spend</div>
              <div className="text-base font-bold">{formatUnits(run.peekSpend)}</div>
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, (gameCards / 42) * 100)}%` }} />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4">
        <ActiveModifiers run={run} />
        {run.unlocked.includes('A♦') && !run.masterPerkUsed && (
          <div className="mt-4 rounded-xl border border-sky-400/40 bg-sky-500/10 p-3">
            <div className="text-xs font-bold uppercase tracking-wide text-sky-200">Master Wild Perk available</div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <select
                value={perkTarget}
                onChange={(e) => setPerkTarget(e.target.value)}
                className="rounded-lg border border-white/20 bg-slate-900 px-2 py-1 text-xs text-white"
              >
                <option value="">Choose an objective…</option>
                {incompleteObjectives.map((item) => (
                  <option key={item.key} value={item.key}>{item.label}</option>
                ))}
              </select>
              <button
                type="button"
                disabled={!perkTarget}
                onClick={() => {
                  const [gameKey, objectiveKey] = perkTarget.split(':');
                  const slot = objectiveKey === 'c' ? 'b' : 'a';
                  let next = autoCompleteHeistObjective(run, gameKey, slot);
                  next = { ...syncHeistVault(next), masterPerkUsed: true };
                  setHeistRun(next);
                  setPerkTarget('');
                }}
                className="rounded-lg bg-sky-400 px-3 py-1 text-xs font-bold text-slate-900 disabled:opacity-40"
              >
                Grant 20%
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {WING_ORDER.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setWing(key)}
              className={`rounded-xl px-3 py-2 text-sm font-bold ${wing === key ? 'bg-amber-400 text-slate-900' : 'bg-white/10 text-white/70 hover:bg-white/20'}`}
            >
              <span className={wing === key ? '' : SUIT_TEXT[HEIST_WINGS[key].suit]}>{HEIST_WINGS[key].suit}</span> {HEIST_WINGS[key].short}
            </button>
          ))}
        </div>

        <div className="mt-4">
          <WingPanel run={run} wingKey={wing} onPlay={play} />
        </div>

        <VaultPanel run={run} />

        <div className="mt-6 flex justify-end">
          <button type="button" onClick={startNewRun} className="rounded-lg border border-rose-400/40 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/10">
            Abandon run and start over
          </button>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-3">
      <div className="text-lg font-bold">{value}</div>
      <div className="text-[11px] uppercase tracking-wide text-white/50">{label}</div>
    </div>
  );
}

function ActiveModifiers({ run }) {
  const effects = useMemo(() => getHeistEffects(run), [run]);
  return (
    <section className="mt-4 rounded-2xl border border-white/10 bg-slate-900/60 p-4">
      <h2 className="text-sm font-bold uppercase tracking-wide text-white/70">Active modifiers</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {WING_ORDER.map((key) => {
          const wing = effects.wings[key];
          const info = HEIST_WINGS[key];
          const limits = heistLimitsForGame(run, heistGames(run).find((g) => g.wing === key)?.key);
          return (
            <div key={key} className="rounded-xl border border-white/10 bg-black/20 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">
                  <span className={SUIT_TEXT[info.suit]}>{info.suit}</span> {info.short}
                </span>
                <span className="text-[10px] text-white/50">Min {limits.minMain} · Max {limits.maxMain} · Side {limits.sideCap}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {wing.perks.length === 0 && wing.curses.length === 0 && <span className="text-[10px] text-white/30">No cards unlocked yet</span>}
                {wing.perks.map((id) => (
                  <span key={id} className={`rounded-full px-2 py-0.5 text-[10px] ${wing.perksDisabled ? 'bg-white/10 text-white/40 line-through' : 'bg-sky-500/20 text-sky-200'}`} title={heistEffectForCard(getHeistCard(id), run)}>
                    {id}
                  </span>
                ))}
                {wing.curses.map((id) => (
                  <span key={id} className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] text-rose-200" title={heistEffectForCard(getHeistCard(id), run)}>
                    {id}
                  </span>
                ))}
              </div>
              {wing.lockdown && !run.vault.open && <div className="mt-1 text-[10px] font-semibold text-rose-300">Wing locked down — perks disabled</div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function VaultPanel({ run }) {
  const vaultOpen = run.vault?.open;
  const queens = run.vault?.queens || {};
  const kings = run.vault?.kings || {};
  const gameCards = countUnlockedGameCards(run);
  const vaultCards = HEIST_ALL_CARDS.filter((c) => c.kind === 'vault' && run.unlocked.includes(c.id));
  return (
    <section className={`mt-6 rounded-2xl border p-4 ${vaultOpen ? 'border-amber-400/40 bg-amber-500/5' : 'border-white/10 bg-slate-950/60'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-amber-300">The Endgame Vault</h2>
        <span className="text-xs text-white/50">
          {vaultOpen ? `${vaultCards.length} / 10 boss cards secured` : `Sealed — unlocks at ${HEIST_VAULT_UNLOCK_AT}/42 game cards (${gameCards}/42)`}
        </span>
      </div>
      {!vaultOpen ? (
        <p className="mt-2 text-xs text-white/60">
          Ten boss cards wait behind the vault door: the four Queens, the four Kings, and the two final Aces. All Wing Lockdown curses lift the moment it opens.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-black/20 p-3">
            <div className="text-xs font-bold uppercase tracking-wide text-white/60">The Four-Wing Rotation (Queens)</div>
            <div className="mt-2 space-y-2">
              {WING_ORDER.map((key) => {
                const done = run.unlocked.includes(`Q${HEIST_WINGS[key].suit}`);
                const count = queens.counts?.[key] || 0;
                const active = queens.next === key;
                return (
                  <div key={key} className="text-xs">
                    <div className="flex justify-between">
                      <span className={done ? 'text-emerald-300' : active ? 'text-white' : 'text-white/40'}>
                        Q{HEIST_WINGS[key].suit} · {HEIST_WINGS[key].short}
                      </span>
                      <span className="text-white/50">{done ? 'Secured' : active ? `${count}/150` : 'Waiting'}</span>
                    </div>
                    <div className="mt-1"><ProgressBar value={done ? 150 : count} target={150} /></div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/20 p-3">
            <div className="text-xs font-bold uppercase tracking-wide text-white/60">The High-Stakes Climb (Kings)</div>
            <div className="mt-2 space-y-2">
              {WING_ORDER.map((key) => {
                const done = run.unlocked.includes(`K${HEIST_WINGS[key].suit}`);
                const count = kings.counts?.[key] || 0;
                return (
                  <div key={key} className="text-xs">
                    <div className="flex justify-between">
                      <span className={done ? 'text-emerald-300' : 'text-white/70'}>K{HEIST_WINGS[key].suit} · {HEIST_WINGS[key].short}</span>
                      <span className="text-white/50">{done ? 'Secured' : `+${count}/100`}</span>
                    </div>
                    <div className="mt-1"><ProgressBar value={count} target={100} color="amber" /></div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/20 p-3 lg:col-span-2">
            <div className="text-xs font-bold uppercase tracking-wide text-white/60">The Sudden-Death Finale (A♠ / A♣)</div>
            <div className="mt-2 grid gap-3 sm:grid-cols-2 text-xs">
              <div>
                <div className="flex justify-between"><span className="text-white/70">A♠ Endurance</span><span className="text-white/50">{run.endurance?.streak || 0}/500 rounds</span></div>
                <div className="mt-1"><ProgressBar value={run.endurance?.streak || 0} target={500} /></div>
                <div className="mt-1 text-[10px] text-white/40">Needs 10 games with 25+ rounds; shows only once 50 cards are home.</div>
              </div>
              <div>
                <div className="flex justify-between"><span className="text-white/70">A♣ Final Clutch</span><span className="text-white/50">{run.vault?.aClubs || 0}/50 max-limit wins</span></div>
                <div className="mt-1"><ProgressBar value={run.vault?.aClubs || 0} target={50} color="amber" /></div>
                <div className="mt-1 text-[10px] text-white/40">Wins at the maximum main wager across 5+ different games.</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
