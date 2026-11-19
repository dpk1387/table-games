import React, { useState } from 'react';
import { X, Plus, Minus, Trash2, Users, Sparkles, Coins, Gamepad2 } from 'lucide-react';
import HelpHover from '@/components/HelpHover';
import { parseBankrollInput, DEFAULT_STARTING_BANKROLL, formatBankroll } from '@/lib/casinoSessionStore';

function ToggleRow({ label, checked, onChange, disabled = false }) {
  return (
    <button
      type="button"
      onClick={() => !disabled && onChange(!checked)}
      disabled={disabled}
      className="flex items-center justify-between w-full text-left py-1 disabled:opacity-40 cursor-pointer"
    >
      <span className="text-sm text-slate-300">{label}</span>
      <span className={`w-9 h-5 rounded-full p-0.5 transition-colors ${checked ? 'bg-[#4a5a4a]' : 'bg-[#2a2f37]'}`}>
        <span className={`block w-4 h-4 rounded-full bg-white transition-transform ${checked ? 'translate-x-4' : ''}`} />
      </span>
    </button>
  );
}

export default function CasinoSetupDialog({ initialMode = 'single', onSave, onClose }) {
  const [mode, setMode] = useState(initialMode || 'single'); // 'single' | 'friends'
  const [sessionName, setSessionName] = useState('');
  const [initialGame, setInitialGame] = useState('blackjack'); // 'blackjack' | 'roulette' | 'baccarat'

  const [houseRulesMode, setHouseRulesMode] = useState('fair'); // 'fair' | 'unfair'

  // Solo configuration
  const [soloBankroll, setSoloBankroll] = useState(String(DEFAULT_STARTING_BANKROLL));

  // Friends configuration
  const [bulkBankroll, setBulkBankroll] = useState(String(DEFAULT_STARTING_BANKROLL));
  const [players, setPlayers] = useState([
    { id: 'p_1', name: 'Player 1', seat: 1, bankroll: String(DEFAULT_STARTING_BANKROLL) },
    { id: 'p_2', name: 'Player 2', seat: 2, bankroll: String(DEFAULT_STARTING_BANKROLL) },
  ]);
  const [dealerChoice, setDealerChoice] = useState('system'); // 'system' | 'random' | playerName
  const [dealerIsHouse, setDealerIsHouse] = useState(true);

  const [error, setError] = useState('');

  const adjustPlayers = (delta) => {
    const nextCount = Math.min(7, Math.max(2, players.length + delta));
    if (nextCount === players.length) return;
    setPlayers((prev) => {
      const arr = [...prev];
      while (arr.length < nextCount) {
        const idx = arr.length + 1;
        arr.push({
          id: 'p_' + Date.now() + '_' + idx,
          name: `Player ${idx}`,
          seat: idx,
          bankroll: bulkBankroll || String(DEFAULT_STARTING_BANKROLL),
        });
      }
      arr.length = nextCount;
      return arr.map((p, i) => ({ ...p, seat: i + 1 }));
    });
  };

  const removePlayer = (i) => {
    if (players.length <= 2) return;
    setPlayers((prev) => {
      const filtered = prev.filter((_, idx) => idx !== i);
      return filtered.map((p, idx) => ({ ...p, seat: idx + 1 }));
    });
  };

  const updatePlayer = (i, field, value) => {
    setPlayers((prev) =>
      prev.map((p, idx) => (idx === i ? { ...p, [field]: value } : p))
    );
  };

  const applyBulkBankroll = () => {
    const parsed = parseBankrollInput(bulkBankroll);
    if (!parsed || parsed <= 0) return;
    setPlayers((prev) => prev.map((p) => ({ ...p, bankroll: String(parsed) })));
  };

  const handleLaunch = () => {
    setError('');

    if (mode === 'single') {
      const bankrollNum = parseBankrollInput(soloBankroll);
      if (!bankrollNum || bankrollNum <= 0) {
        setError('Please enter a valid starting bankroll.');
        return;
      }

      onSave({
        mode: 'single',
        name: sessionName.trim() || undefined,
        startingBankroll: bankrollNum,
        initialGame,
        houseRulesMode,
      });
    } else {
      // Friends mode validation
      if (players.length < 2) {
        setError('At least 2 players are required for a multiplayer table.');
        return;
      }

      for (let i = 0; i < players.length; i++) {
        const bal = parseBankrollInput(players[i].bankroll);
        if (!bal || bal <= 0) {
          setError(`Player ${i + 1} (${players[i].name || 'Unnamed'}) must have a positive bankroll.`);
          return;
        }
      }

      const validPlayers = players.map((p, idx) => ({
        id: p.id || 'p_' + Date.now() + '_' + idx,
        name: p.name.trim() || `Player ${idx + 1}`,
        seat: idx + 1,
        bankroll: parseBankrollInput(p.bankroll) || DEFAULT_STARTING_BANKROLL,
      }));

      onSave({
        mode: 'friends',
        name: sessionName.trim() || 'Casino Night',
        startingBankroll: validPlayers[0]?.bankroll || DEFAULT_STARTING_BANKROLL,
        initialGame,
        houseRulesMode,
        players: validPlayers,
        dealerChoice,
        dealerIsHouse,
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#2a2f37] bg-[#1e2227] p-6 shadow-2xl text-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold text-white">Casino Session Setup</h2>
            <HelpHover
              sections={[
                {
                  title: 'Play Solo vs Friends',
                  body: 'Play Solo: Experience single-player games directly against the house. Play with Friends: Host a 2 to 7 player table with hot-seat turn taking and optional player banking.',
                },
                {
                  title: 'Advantage vs Fair vs Unfair vs Rigged House Rules',
                  body: 'Advantage: Player-edge rules (4-deck BJ w/ Hi-Lo count & 5-Card Charlie, No-Zero Roulette w/ 2% win bonus, 1:1 Banker & 3:2 Natural 9 Baccarat, Joker Video Poker, etc.). Fair: Standard player-friendly casino rules. Unfair: Worse payouts (6:5 BJ, Double 0 Roulette, 8:1 Tie, Crapless Craps). Rigged: Extreme house edge.',
                },
                {
                  title: 'Dealer Acts as House',
                  body: 'Default ON. When enabled and a player is dealer, non-dealer player wins come out of the dealer player\'s bankroll, and losses go to the dealer. When OFF, the casino system bank handles all payouts.',
                },
              ]}
            />
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white cursor-pointer p-1 rounded-lg transition-colors"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Session Name (Optional) */}
        <div className="mb-4">
          <label className="text-xs text-slate-300 font-semibold block mb-1">
            Session Name (Optional)
          </label>
          <input
            type="text"
            value={sessionName}
            onChange={(e) => setSessionName(e.target.value)}
            placeholder={mode === 'friends' ? 'e.g. Friday Casino Night' : 'e.g. High Roller VIP'}
            className="w-full rounded-lg bg-[#15181d] border border-[#2a2f37] px-3.5 py-2 text-white text-sm focus:outline-none focus:border-[#4a5a4a] placeholder:text-slate-500"
          />
        </div>

        {/* Mode Switcher & Initial Game Selector & House Rules */}
        <div className="flex flex-wrap items-center gap-4 mb-5">
          <div className="flex rounded-lg border border-[#2a2f37] overflow-hidden">
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`px-4 py-2 text-sm cursor-pointer font-medium transition-colors ${
                mode === 'single' ? 'bg-[#4a5a4a] text-white' : 'bg-[#15181d] text-slate-300 hover:text-white'
              }`}
            >
              Play Solo
            </button>
            <button
              type="button"
              onClick={() => setMode('friends')}
              className={`px-4 py-2 text-sm cursor-pointer font-medium transition-colors ${
                mode === 'friends' ? 'bg-[#4a5a4a] text-white' : 'bg-[#15181d] text-slate-300 hover:text-white'
              }`}
            >
              Play with Friends
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">First Table</span>
            <select
              value={initialGame}
              onChange={(e) => setInitialGame(e.target.value)}
              className="rounded-lg border border-[#2a2f37] bg-[#15181d] px-3 py-2 text-sm text-white cursor-pointer"
            >
              <option value="blackjack">Blackjack</option>
              <option value="freebet">Free Bet Blackjack</option>
              <option value="spanish21">Spanish 21</option>
              <option value="roulette">Roulette</option>
              <option value="baccarat">Baccarat</option>
              <option value="craps">Craps</option>
              <option value="ultimateth">Ultimate Texas Hold 'Em</option>
              <option value="threecard">3 Card Poker</option>
              <option value="caribbeanstud">Caribbean Stud</option>
              <option value="crazy4poker">Crazy 4 Poker</option>
              <option value="paigow">Face Up Pai Gow</option>
              <option value="mississippistud">Mississippi Stud</option>
              <option value="letitride">Let It Ride</option>
              <option value="videopoker">Video Poker</option>
              <option value="sicbo">Sic Bo</option>
              <option value="keno">Keno</option>
            </select>
          </div>

            <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Rules</span>
            <select
              value={houseRulesMode}
              onChange={(e) => setHouseRulesMode(e.target.value)}
              className="rounded-lg border border-[#2a2f37] bg-[#15181d] px-3 py-2 text-sm text-white cursor-pointer font-medium"
            >
              <option value="advantage">Advantage</option>
              <option value="fair">Fair</option>
              <option value="unfair">Unfair</option>
              <option value="rigged">Rigged</option>
            </select>
          </div>
        </div>

        {/* SOLO MODE CONTENT */}
        {mode === 'single' ? (
          <div className="space-y-4 mb-6">
            <div className="rounded-xl border border-[#2a2f37] bg-[#15181d] p-4 space-y-3">
              <span className="text-xs text-slate-300 font-semibold block">
                Starting Bankroll
              </span>

              {/* Quick Presets */}
              <div className="flex flex-wrap items-center gap-2">
                {[500, 1000, 2500, 5000, 10000].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSoloBankroll(String(preset))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border transition-colors ${
                      soloBankroll === String(preset)
                        ? 'bg-[#4a5a4a] text-white border-emerald-500/60'
                        : 'bg-[#1e2227] text-slate-300 border-[#2a2f37] hover:border-slate-500'
                    }`}
                  >
                    {formatBankroll(preset)} {preset === 1000 ? '(Default)' : ''}
                  </button>
                ))}
              </div>

              {/* Custom Input */}
              <div className="flex items-center gap-3 pt-1 max-w-md">
                <input
                  type="text"
                  value={soloBankroll}
                  onChange={(e) => setSoloBankroll(e.target.value)}
                  placeholder="1000 (supports K, M, B e.g. 50K, 5M, 1B)"
                  className="w-full rounded-md bg-[#1e2227] border border-[#2a2f37] px-3 py-2 text-white text-sm focus:outline-none focus:border-[#4a5a4a]"
                />
                <span className="text-[11px] text-slate-500 whitespace-nowrap">Supports K / M / B</span>
              </div>
            </div>

            {/* Feature Highlights Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="rounded-xl border border-[#2a2f37] bg-[#15181d] p-3 text-xs">
                <span className="font-bold text-white block mb-1">♠ Blackjack</span>
                <p className="text-slate-400 leading-relaxed">
                  {houseRulesMode === 'advantage'
                    ? '4-deck shoe (no cut card), live Hi-Lo count, 5-Card Charlie auto-win, 3:2 BJ, S17, Late Surrender, DAS, 5 side bets.'
                    : houseRulesMode === 'rigged'
                    ? '6:5 Blackjack, Dealer hits soft 17 (H17), no DAS, Double 10/11 only, Dealer pushes on 22, 5 side bets.'
                    : houseRulesMode === 'unfair'
                    ? '6:5 Blackjack payout, Dealer hits soft 17 (H17), no resplitting Aces, 5 side bets.'
                    : '3:2 Blackjack payout, Dealer stands on all 17s (S17), Late Surrender, DAS, 5 side bets.'}
                </p>
              </div>

              <div className="rounded-xl border border-[#2a2f37] bg-[#15181d] p-3 text-xs">
                <span className="font-bold text-white block mb-1">
                  {houseRulesMode === 'advantage'
                    ? '🎡 No-Zero Roulette'
                    : houseRulesMode === 'rigged'
                    ? '🎡 Triple Zero Roulette'
                    : houseRulesMode === 'unfair'
                    ? '🎡 American Roulette'
                    : '🎡 European Roulette'}
                </span>
                <p className="text-slate-400 leading-relaxed">
                  {houseRulesMode === 'advantage'
                    ? 'No-zero 36-pocket wheel (1–36 only), all wins pay a 2% bonus rounded to the lowest chip denomination.'
                    : houseRulesMode === 'rigged'
                    ? 'Triple Zero (0, 00, 000) wheel, 39 pockets, Straight Up pays 32:1, Basket Bet (6:1), interactive felt grid.'
                    : houseRulesMode === 'unfair'
                    ? 'Double Zero (0 and 00) American wheel, 38 pockets, Basket Bet (6:1), interactive felt grid with straights, splits, and dozens.'
                    : 'Single Zero European wheel, 37 pockets, First 4 (8:1), animated spins, interactive felt grid with straights, splits, and dozens.'}
                </p>
              </div>

              <div className="rounded-xl border border-[#2a2f37] bg-[#15181d] p-3 text-xs">
                <span className="font-bold text-white block mb-1">🀄 Baccarat</span>
                <p className="text-slate-400 leading-relaxed">
                  {houseRulesMode === 'advantage'
                    ? 'Player 1:1 (Natural 9 pays 3:2), Banker 1:1 (no 5% commission), Tie 9:1, Pairs 11:1, Dragon Bonus, Big/Small bets.'
                    : houseRulesMode === 'rigged'
                    ? 'Player 1:1, Banker wins w/ 6 pays 1:2 & w/ 7 pushes, Tie 7:1, Pairs 9:1, Dragon Bonus, Big/Small bets.'
                    : houseRulesMode === 'unfair'
                    ? 'Player 1:1, Banker 0.95:1, Tie 8:1, Pairs 10:1, Dragon Bonus (Win by 7: 5:1, max 30:1), Big/Small bets.'
                    : 'Player 1:1, Banker 0.95:1, Tie 9:1, Pairs 11:1, Dragon Bonus (Win by 7: 6:1, max 30:1), Big/Small bets.'}
                </p>
              </div>

              <div className="rounded-xl border border-[#2a2f37] bg-[#15181d] p-3 text-xs">
                <span className="font-bold text-white block mb-1">🎲 Craps</span>
                <p className="text-slate-400 leading-relaxed">
                  {houseRulesMode === 'advantage'
                    ? 'Standard Craps with 2 pushing on Pass Line & 11 pushing on Don\'t Pass come-out, Free Odds, 3:1 Field 12, All Tall/Small.'
                    : houseRulesMode === 'rigged'
                    ? 'Crapless Craps, Free Odds disabled, 2/3/7/12 lose on come-out roll, Field 12 pays 2:1, Hardways, All Tall/Small.'
                    : houseRulesMode === 'unfair'
                    ? 'Crapless Craps (2, 3, 11, 12 are point numbers), Place Bets 2-12, Field 12 pays 2:1, Free Odds, Hardways, All Tall/Small.'
                    : 'Standard Craps, Pass Line & Free Odds, Place Bets 4-10, Field 12 pays 3:1, Props & Horn, Hardways, All Tall/Small.'}
                </p>
              </div>

              <div className="rounded-xl border border-[#2a2f37] bg-[#15181d] p-3 text-xs">
                <span className="font-bold text-white block mb-1">🃏 Table Games</span>
                <p className="text-slate-400 leading-relaxed">
                  {houseRulesMode === 'advantage'
                    ? 'UTH (Flop 2x/3x), 3 Card Poker (1 dealer card exposed), Pai Gow (player wins copies), Mississippi Stud (10s win), Let It Ride (8s+ win).'
                    : houseRulesMode === 'rigged'
                    ? 'UTH (Q/4+, lower Blind), 3CP (K+ qual, lower bonuses), Pai Gow (Q/K/A push), Mississippi Stud (7s/8s lose, J push), LIR (J+).'
                    : houseRulesMode === 'unfair'
                    ? 'UTH (6:1 Trips Flush), 3 Card Poker (reduced Pair+/6-Card), Face Up Pai Gow (3:1 Flush), Mississippi Stud (reduced quads), Let It Ride (500:1 RF).'
                    : 'Ultimate Texas Hold \'Em, 3 Card Poker, Face Up Pai Gow (dealer pushes A-high), Mississippi Stud (6s-10s push, J+ win), Let It Ride (10s+ win).'}
                </p>
              </div>

              <div className="rounded-xl border border-[#2a2f37] bg-[#15181d] p-3 text-xs">
                <span className="font-bold text-white block mb-1">🎰 Other Games</span>
                <p className="text-slate-400 leading-relaxed">
                  {houseRulesMode === 'advantage'
                    ? 'Video Poker (9/6 Jacks + Wild Joker), Sic Bo (Big/Small/Odd/Even win on Triples), Keno (1–74 draw & selection).'
                    : houseRulesMode === 'rigged'
                    ? 'Video Poker (6/5 Queens or Better), Sic Bo (Big/Small/Odd/Even lose on Doubles & Triples), Keno (only 18 balls drawn).'
                    : houseRulesMode === 'unfair'
                    ? 'Video Poker (8/5 Jacks or Better), Sic Bo (150:1 Specific Triple, 24:1 Any Triple), Keno (1–80 draw, reduced spot payouts).'
                    : 'Video Poker (9/6 Jacks or Better), Sic Bo (180:1 Specific Triple, 30:1 Any Triple), Keno (1–80 grid with 20-ball draw & autoplay).'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* PLAY WITH FRIENDS CONTENT */
          <div className="space-y-4 mb-6">
            {/* Player Counter & Bulk Bankroll Apply */}
            <div className="flex flex-wrap items-center gap-4 p-3 rounded-xl border border-[#2a2f37] bg-[#15181d]">
              <div className="flex items-center gap-3">
                <span className="text-sm text-slate-300 font-semibold">Players</span>
                <button
                  type="button"
                  onClick={() => adjustPlayers(-1)}
                  className="rounded-md bg-[#2a2f37] p-1.5 text-white hover:bg-[#363c45] cursor-pointer"
                >
                  <Minus size={16} />
                </button>
                <span className="w-8 text-center text-white font-bold">{players.length}</span>
                <button
                  type="button"
                  onClick={() => adjustPlayers(1)}
                  className="rounded-md bg-[#2a2f37] p-1.5 text-white hover:bg-[#363c45] cursor-pointer"
                >
                  <Plus size={16} />
                </button>
                <span className="text-[11px] text-slate-400">table size (2 to 7 players)</span>
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <span className="text-xs text-slate-400">Set all bankrolls</span>
                <input
                  type="text"
                  value={bulkBankroll}
                  onChange={(e) => setBulkBankroll(e.target.value)}
                  placeholder="1000"
                  className="w-24 rounded-md bg-[#1e2227] border border-[#2a2f37] px-3 py-1.5 text-white text-sm"
                />
                <button
                  type="button"
                  onClick={applyBulkBankroll}
                  className="rounded-md bg-[#4a5a4a] hover:bg-[#5a6a5a] text-white text-xs px-3 py-1.5 font-semibold cursor-pointer transition-colors"
                >
                  Apply to all
                </button>
              </div>
            </div>

            {/* Players Grid (SetupDialog 2-column card structure) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {players.map((p, i) => (
                <div key={p.id || i} className="rounded-lg border border-[#2a2f37] bg-[#15181d] p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs text-slate-400 font-medium">Seat {i + 1}</div>
                    {players.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removePlayer(i)}
                        className="text-slate-500 hover:text-rose-400 p-1 rounded cursor-pointer transition-colors"
                        title="Remove player"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>

                  <input
                    value={p.name}
                    onChange={(e) => updatePlayer(i, 'name', e.target.value)}
                    placeholder={`Player ${i + 1}`}
                    className="w-full rounded-md bg-[#1e2227] border border-[#2a2f37] px-3 py-2 text-white text-sm mb-2 focus:outline-none focus:border-[#4a5a4a] placeholder:text-slate-500"
                  />

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500">Bankroll</span>
                    <input
                      type="text"
                      value={p.bankroll}
                      onChange={(e) => updatePlayer(i, 'bankroll', e.target.value)}
                      placeholder="1000"
                      className="flex-1 rounded-md bg-[#1e2227] border border-[#2a2f37] px-3 py-1.5 text-white text-sm focus:outline-none focus:border-[#4a5a4a] placeholder:text-slate-500"
                    />
                  </div>
                </div>
              ))}
            </div>

            {players.length < 7 && (
              <div>
                <button
                  type="button"
                  onClick={() => adjustPlayers(1)}
                  className="px-3.5 py-2 rounded-lg border border-dashed border-[#2a2f37] hover:border-emerald-500/50 bg-[#15181d] hover:bg-[#1a2027] text-xs font-semibold text-emerald-400 flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus size={14} /> Add Player ({players.length + 1} of 7)
                </button>
              </div>
            )}

            {/* Table Dealer & House Banking Settings */}
            <div className="rounded-lg border border-[#2a2f37] bg-[#15181d] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-sm text-slate-200 font-semibold block">Designated Table Dealer</span>
                  <span className="text-xs text-slate-400">Choose who deals or acts as the bank</span>
                </div>
                <select
                  value={dealerChoice}
                  onChange={(e) => setDealerChoice(e.target.value)}
                  className="rounded-lg border border-[#2a2f37] bg-[#1e2227] px-3 py-2 text-sm text-white cursor-pointer"
                >
                  <option value="system">System / House Dealer</option>
                  <option value="random">Random Player</option>
                  {players.map((p, i) => (
                    <option key={p.id || i} value={p.name || `Player ${i + 1}`}>
                      {p.name || `Player ${i + 1}`} (Seat {i + 1})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2 border-t border-[#2a2f37]">
                <ToggleRow
                  label="Dealer acts as House (Dealer collects losses & pays player wins)"
                  checked={dealerIsHouse}
                  onChange={setDealerIsHouse}
                />
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                  Default ON. When enabled and a player is dealer, non-dealer player wins are deducted from the dealer&apos;s bankroll and losses go directly to the dealer. When OFF, the house pays all wins.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error Notification */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-950/70 border border-rose-500/50 text-rose-300 text-xs">
            {error}
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-[#2a2f37]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#2a2f37] hover:bg-[#363c45] text-slate-300 text-sm px-4 py-2 cursor-pointer transition-colors"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleLaunch}
            className="rounded-md bg-[#4a5a4a] hover:bg-[#5a6a5a] text-white text-sm px-5 py-2.5 font-semibold cursor-pointer shadow-lg transition-colors flex items-center gap-2"
          >
            <Coins size={16} /> Start Casino Session →
          </button>
        </div>
      </div>
    </div>
  );
}
