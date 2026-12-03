import { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  HEIST_ALL_CARDS,
  HEIST_GAME_COUNT,
  HEIST_PEEK_MAX,
  HEIST_TOTAL_ROUNDS_TARGET,
  HEIST_VAULT_UNLOCK_AT,
  HEIST_WINGS,
  countUnlockedGameCards,
  canEnterHeistGame,
  createHeistRun,
  enterHeistGame,
  getHeistCard,
  getHeistEffects,
  heistCardForSlot,
  heistEffectForCard,
  heistGame,
  heistGameProgress,
  heistGames,
  heistWingForCard,
  heistLimitsForGame,
  heistPairsFor,
  heistPeekCost,
  heistPeekRemaining,
  heistSlotReadyCount,
  heistVaultEligibility,
  heistVaultProgress,
  isHeistRunOver,
  objectivePercent,
  peekHeistCard,
  selectHeistVaultCards,
  syncHeistVault,
  unlockHeistCard,
  vaultMeterComplete,
} from '../lib/casino/houseDeckHeist.js';
import {
  clearHeistRun,
  getHeistBest,
  getHeistRun,
  recordHeistFinished,
  setHeistRun,
  subscribeHeist,
} from '../lib/casino/heistStore.js';
import { UTH_TRASH_HANDS } from '../lib/casino/houseDeckHeistObjectives.js';

const WING_ORDER = ['spades', 'hearts', 'clubs', 'diamonds'];

const SUIT_TEXT = { '♠': 'text-slate-100', '♥': 'text-rose-400', '♣': 'text-emerald-300', '♦': 'text-sky-300' };
const OBJECTIVE_KEYS = ['a', 'b', 'c', 'd'];

function formatUnits(value) {
  const rounded = Math.round((value || 0) * 100) / 100;
  return rounded.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function ProgressBar({ value, target, color = 'emerald' }) {
  const pct = target ? Math.min(100, Math.round((value / target) * 100)) : 0;
  const hex = color === 'rose' ? '#fb7185' : color === 'amber' ? '#fbbf24' : color === 'sky' ? '#38bdf8' : '#34d399';
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: hex }} />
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
    <div className="mt-1.5 grid grid-cols-8 gap-1 sm:grid-cols-10">
      {UTH_TRASH_HANDS.map((hand) => (
        <span key={hand} className="rounded bg-white/10 px-1 py-0.5 text-center font-mono text-[10px] font-bold text-white/70">
          {hand}
        </span>
      ))}
    </div>
  );
}

function ObjectiveLine({ label, objective, gameKey }) {
  if (!objective) return null;
  return (
    <div className="mt-2">
      <div className="flex items-start justify-between gap-2 text-[11px]">
        <span className="min-w-0 text-white/80">
          <span className={`mr-1 font-black ${objective.complete ? 'text-emerald-300' : 'text-amber-300'}`}>Objective {label}</span>
          {objective.text}
        </span>
        <span className={`shrink-0 font-mono text-[10px] ${objective.complete ? 'text-emerald-300' : 'text-white/50'}`}>
          {objective.value} / {objective.target}
        </span>
      </div>
      <div className="mt-1">
        <ProgressBar value={objective.value} target={objective.target} color={objective.complete ? 'emerald' : 'amber'} />
      </div>
      {gameKey === 'ultimateth' && label === 'C' && <UthTrashGrid />}
    </div>
  );
}

function CardBack({ color }) {
  return (
    <div className={`flex h-full flex-col items-center justify-center rounded-lg border border-white/10 ${color === 'red' ? 'bg-rose-950/70' : 'bg-sky-950/70'}`}>
      <div className="h-6 w-4 rounded border border-white/30 bg-[repeating-linear-gradient(45deg,rgba(255,255,255,0.18)_0_2px,transparent_2px_4px)]" />
      <span className="mt-1 text-[9px] uppercase tracking-wide text-white/40">Sealed</span>
    </div>
  );
}

function CardFace({ card, run, gameName }) {
  const rank = card.rank || String(card.id || '').slice(0, -1);
  const suit = card.suit || String(card.id || '').slice(-1);
  const wingKey = heistWingForCard(run, card);
  const wing = wingKey ? HEIST_WINGS[wingKey] : null;
  const effectText = heistEffectForCard(card, run);
  const effect = wing ? effectText.replace(`${wing.label} — `, '') : effectText;
  return (
    <div className="flex h-full flex-col rounded-lg border border-white/20 bg-slate-900/80 p-2">
      <div className="flex h-1/2 items-center justify-center gap-1 border-b border-white/10">
        <span className={`text-lg font-black leading-none ${SUIT_TEXT[suit] || 'text-white'}`}>{rank}</span>
        <span className={`text-lg leading-none ${SUIT_TEXT[suit] || 'text-white'}`}>{suit}</span>
      </div>
      <div className="flex h-1/2 flex-col justify-center gap-0.5 pt-1">
        <span className="text-[9px] font-semibold uppercase tracking-wide text-amber-200/80">
          {wing ? `${wing.suit} ${wing.short} Wing` : card.kind === 'vault' ? 'Vault Boss' : card.kind === 'perk' ? 'Perk' : 'Curse'}
        </span>
        <span className="line-clamp-4 text-[9px] leading-tight text-white/70">{effect}</span>
        {gameName && <span className="truncate text-[8px] text-white/40">From {gameName}</span>}
      </div>
    </div>
  );
}

function SlotBlock({ run, gameKey, slot, onPeek, onPlay, disabled }) {
  const progress = heistGameProgress(run, gameKey);
  const g = run?.games?.[gameKey];
  if (!progress || !g) return null;
  const block = progress.slots[slot];
  const card = heistCardForSlot(run, gameKey, slot);
  const revealed = block.revealed || g.faceUp === slot;
  const complete = block.readyCount;
  const cost = heistPeekCost(run, gameKey);
  const pairLabel = (heistPairsFor(run, gameKey)?.[slot] || []).map((key) => key.toUpperCase()).join(' + ');
  return (
    <div className={`rounded-xl border p-2.5 ${block.opened ? 'border-emerald-400/40 bg-emerald-500/5' : 'border-white/10 bg-black/20'}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wide text-amber-300">
            Card Slot {slot === 'a' ? 1 : 2} · {block.opened ? pairLabel : 'hidden pair'}
          </div>
          <div className="text-[10px] text-white/50">{complete} / 2 objectives complete</div>
        </div>
        {block.opened ? (
          <span className="rounded bg-emerald-400/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-300">Unlocked</span>
        ) : (
          <button
            type="button"
            onClick={() => onPeek(gameKey, slot)}
            disabled={disabled || revealed || heistPeekRemaining(run) <= 0 || run.bankroll < cost}
            className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white/80 hover:bg-white/20 disabled:opacity-40"
            title={`Reveal this slot's card for ${cost} units`}
          >
            {revealed ? 'Face up' : `Peek ${cost}`}
          </button>
        )}
      </div>
      <div className="mt-2 h-20">
        {revealed ? <CardFace card={card} run={run} gameName={heistGame(run, gameKey)?.name} /> : <CardBack color={card?.kind === 'curse' ? 'red' : 'blue'} />}
      </div>
      {block.opened && (
        <div className="mt-1 text-[10px] text-white/50">Pair proved out — card secured.</div>
      )}
    </div>
  );
}

function GameRow({ run, game, onPlay, onPeek }) {
  const progress = heistGameProgress(run, game.key);
  if (!progress) return null;
  const limits = heistLimitsForGame(run, game.key);
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-white">{game.name}</h3>
        <button
          type="button"
          onClick={() => onPlay(game.key)}
          className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-slate-900 hover:bg-amber-300"
        >
          Play
        </button>
      </div>
      <div className="mt-1 flex flex-wrap gap-1">
        <LimitPill label="Min" value={limits.minMain} />
        <LimitPill label="Max" value={limits.maxMain} />
        <LimitPill label="Side cap" value={limits.sideCap} />
      </div>
      <div className="mt-2 grid gap-2 md:grid-cols-2">
        <SlotBlock run={run} gameKey={game.key} slot="a" onPeek={onPeek} disabled={false} />
        <SlotBlock run={run} gameKey={game.key} slot="b" onPeek={onPeek} disabled={false} />
      </div>
      <div className="mt-2 space-y-1 rounded-xl border border-white/10 bg-black/20 p-2">
        {['a', 'b', 'c', 'd'].map((key) => (
          <ObjectiveLine key={key} label={key.toUpperCase()} objective={progress.objectives[key]} gameKey={game.key} />
        ))}
      </div>
    </div>
  );
}

function WingPanel({ run, wingKey, onPlay, onPeek }) {
  const wing = HEIST_WINGS[wingKey];
  const games = useMemo(() => heistGames(run).filter((game) => game.wing === wingKey), [run, wingKey]);
  return (
    <section className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-white">
          <span className={SUIT_TEXT[wing.suit]}>{wing.suit}</span> {wing.label}
        </h2>
        <span className="text-xs text-white/50">{games.length} games · {games.length * 2} cards</span>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        {games.map((game) => (
          <div key={game.key} className="rounded-xl border border-white/10 bg-black/20 p-2">
            <GameRow run={run} game={game} onPlay={onPlay} onPeek={onPeek} />
          </div>
        ))}
      </div>
    </section>
  );
}

function ActiveModifiers({ run }) {
  const effects = useMemo(() => getHeistEffects(run), [run]);
  return (
    <section className="mt-4 rounded-2xl border border-white/10 bg-slate-900/60 p-4">
      <h2 className="text-sm font-bold uppercase tracking-wide text-white/70">Unlocked cards in play</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {WING_ORDER.map((key) => {
          const wing = effects.wings[key];
          const limits = heistLimitsForGame(run, heistGames(run).find((g) => g.wing === key)?.key);
          return (
            <div key={key} className="rounded-xl border border-white/10 bg-black/20 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">
                  <span className={SUIT_TEXT[HEIST_WINGS[key].suit]}>{HEIST_WINGS[key].suit}</span> {HEIST_WINGS[key].short}
                </span>
                <span className="text-[10px] text-white/50">Min {limits.minMain} · Max {limits.maxMain} · Side {limits.sideCap}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {wing.perks.length === 0 && wing.curses.length === 0 && <span className="text-[10px] text-white/30">No cards unlocked yet</span>}
                {wing.perks.map((effect) => (
                  <span key={effect.cardId} className="rounded-full bg-sky-500/20 px-2 py-0.5 text-[10px] text-sky-200" title={effect.text}>
                    {effect.cardId} · {effect.name}
                  </span>
                ))}
                {wing.curses.map((effect) => (
                  <span key={effect.cardId} className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] text-rose-200" title={effect.text}>
                    {effect.cardId} · {effect.name}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function VaultCardTile({ entry, run, onSelect }) {
  const { card, value, target, complete, secured, selected, text } = entry;
  return (
    <button
      type="button"
      onClick={() => onSelect(card.id)}
      disabled={secured}
      className={`rounded-xl border p-2 text-left ${secured ? 'border-emerald-400/50 bg-emerald-500/10' : selected ? 'border-amber-400/60 bg-amber-500/10' : 'border-white/10 bg-black/20 hover:border-white/30'}`}
    >
      <div className="flex items-center justify-between">
        <span className={`text-base font-black ${SUIT_TEXT[card.suit]}`}>{card.id}</span>
        <span className="text-[9px] uppercase tracking-wide text-white/50">{secured ? 'Secured' : selected ? 'Selected' : complete ? 'Ready' : 'Locked'}</span>
      </div>
      <div className="mt-1 truncate text-[10px] text-white/60" title={text}>{text}</div>
      <div className="mt-1 flex items-center justify-between text-[10px] text-white/50">
        <span>{value} / {target}</span>
        <span>{objectivePercent(value, target)}%</span>
      </div>
      <div className="mt-1"><ProgressBar value={value} target={target} color={complete ? 'emerald' : 'sky'} /></div>
    </button>
  );
}

function VaultPanel({ run, onSelect }) {
  const vaultOpen = run.vault?.open;
  const gameCards = countUnlockedGameCards(run);
  const progress = heistVaultProgress(run);
  const remaining = heistVaultEligibility(run);
  return (
    <section className={`mt-6 rounded-2xl border p-4 ${vaultOpen ? 'border-amber-400/40 bg-amber-500/5' : 'border-white/10 bg-slate-950/60'}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-amber-300">The Endgame Vault</h2>
        <span className="text-xs text-white/50">
          {vaultOpen
            ? `${run.unlocked.filter((id) => getHeistCard(id)?.kind === 'vault').length} / 12 boss cards secured`
            : `Sealed — unlocks at ${HEIST_VAULT_UNLOCK_AT}/40 game cards (${gameCards}/40)`}
        </span>
      </div>
      {!vaultOpen ? (
        <p className="mt-2 text-xs text-white/60">
          Twelve boss cards wait behind the vault door: the four Queens, the four Kings, and the four Aces. Choose two cards to work on at a time.
        </p>
      ) : (
        <>
          {remaining > 0 && (
            <p className="mt-2 text-xs text-amber-200">
              {progress?.tier === 'aces'
                ? `${remaining} more game cards needed (or eight more lower boss cards) before the Aces open.`
                : `${remaining} more game cards needed to unlock the next tier.`}
            </p>
          )}
          <div className="mt-3 text-[11px] uppercase tracking-wide text-white/50">
            Tier: {progress?.tier === 'queens' ? 'Queens' : progress?.tier === 'kings' ? 'Kings' : 'Aces'} · {run.vault.selected?.length || 0} / 2 selected
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {(progress?.cards || []).map((entry) => (
              <VaultCardTile key={entry.card.id} entry={entry} run={run} onSelect={onSelect} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default function HouseDeckHeist() {
  const run = useSyncExternalStore(subscribeHeist, getHeistRun, getHeistRun);
  const best = getHeistBest();
  const navigate = useNavigate();
  const [wing, setWing] = useState('spades');
  const [confirmRestart, setConfirmRestart] = useState(false);
  const restartLock = useRef(false);
  const finishedRef = useState(() => ({ done: false }))[0];

  const gameCards = run ? countUnlockedGameCards(run) : 0;

  if (!run) {
    return (
      <div className="min-h-screen bg-slate-950 text-white">
        <div className="mx-auto max-w-4xl px-4 py-10">
          <Link to="/" className="text-xs text-white/50 hover:text-white">← Back to lobby</Link>
          <h1 className="mt-3 text-4xl font-black tracking-tight text-amber-300">The House Deck Heist</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/70">
            The endgame challenge. One run, {HEIST_GAME_COUNT} games drawn at random, one 2,500 unit bankroll. Each game hides a Perk and a Curse,
            and each card is locked behind a secret pair of that game's four objectives.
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
            <li>• {HEIST_GAME_COUNT} random games, two cards each: 20 Perks (2–6) and 20 Curses (7–J).</li>
            <li>• 12 Vault boss cards (Q, K, A) reveal once {HEIST_VAULT_UNLOCK_AT} game cards are unlocked; Aces wait for 48/52.</li>
            <li>• Autoplay is limited to roulette, craps, Sic Bo, baccarat and Casino War — every other game is played by hand.</li>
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

  const runGame = (gameKey) => {
    const gate = canEnterHeistGame(run, gameKey);
    if (!gate.ok) {
      // eslint-disable-next-line no-alert
      window.alert(gate.reason);
      return;
    }
    const entered = enterHeistGame(run, gameKey);
    if (entered !== run) setHeistRun(entered);
    navigate(`/casino?heist=${gameKey}`);
  };
  const runHasProgress = () => {
    const collected = countUnlockedGameCards(run) + run.unlocked.filter((id) => getHeistCard(id)?.kind === 'vault').length;
    const started = Object.values(run.progress || {}).some((game) =>
      Object.values(game || {}).some((objective) => (objective?.value || 0) > 0)
    );
    return collected > 0 || started || run.rounds > 0;
  };
  const restartRun = () => {
    if (!runHasProgress()) {
      doRestartRun();
      return;
    }
    setConfirmRestart(true);
  };
  const doRestartRun = () => {
    if (restartLock.current) return;
    restartLock.current = true;
    setConfirmRestart(false);
    clearHeistRun();
    finishedRef.done = false;
    setHeistRun(createHeistRun());
    setTimeout(() => {
      restartLock.current = false;
    }, 800);
  };
  const peek = (gameKey, slot) => {
    const result = peekHeistCard(run, gameKey, slot);
    if (result.ok) {
      setHeistRun(syncHeistVault(result.run));
    } else if (result.reason) {
      // eslint-disable-next-line no-alert
      window.alert(result.reason);
    }
  };
  const selectVaultCard = (cardId) => {
    if (!run.vault?.open || run.unlocked.includes(cardId)) return;
    const selected = run.vault.selected || [];
    const next = selected.includes(cardId)
      ? selected.filter((id) => id !== cardId)
      : [...selected, cardId].slice(-2);
    setHeistRun(selectHeistVaultCards(run, next));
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
            <Stat label="Bankroll" value={formatUnits(run.bankroll)} />
          </div>
          <button type="button" onClick={restartRun} className="mt-8 rounded-xl bg-amber-400 px-6 py-3 text-sm font-black uppercase tracking-wide text-slate-900 hover:bg-amber-300">
            Start a new run
          </button>
        </div>
      </div>
    );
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
              <div className="text-base font-bold">{gameCards} / 40 <span className="text-white/40">+ {run.unlocked.filter((id) => getHeistCard(id)?.kind === 'vault').length}/12 vault</span></div>
            </div>
            <div>
              <div className="text-white/40">Rounds</div>
              <div className="text-base font-bold">{run.rounds.toLocaleString()}</div>
            </div>
            <div>
              <div className="text-white/40">Peeks left</div>
              <div className="text-base font-bold">{heistPeekRemaining(run)} <span className="text-white/40">· {heistPeekCost(run, heistGames(run)[0]?.key)} each</span></div>
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-amber-400" style={{ width: `${Math.min(100, (gameCards / 40) * 100)}%` }} />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4">
        <ActiveModifiers run={run} />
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
          <WingPanel run={run} wingKey={wing} onPlay={runGame} onPeek={peek} />
        </div>

        <VaultPanel run={run} onSelect={selectVaultCard} />

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
          {confirmRestart ? (
            <>
              <span className="text-xs font-semibold text-rose-200">
                Erase this run, its cards and every objective completed?
              </span>
              <button
                type="button"
                onClick={doRestartRun}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-black text-white hover:bg-rose-500"
              >
                Yes, erase run
              </button>
              <button
                type="button"
                onClick={() => setConfirmRestart(false)}
                className="rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-white/70 hover:bg-white/10"
              >
                Cancel
              </button>
            </>
          ) : (
            <button type="button" onClick={restartRun} className="rounded-lg border border-rose-400/40 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/10">
              Abandon run and start over
            </button>
          )}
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
