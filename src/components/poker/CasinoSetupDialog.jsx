import React, { useState } from 'react';
import { X, Coins } from 'lucide-react';
import HelpHover from '@/components/HelpHover';
import { parseBankrollInput, DEFAULT_STARTING_BANKROLL, formatBankroll } from '@/lib/casinoSessionStore';

export default function CasinoSetupDialog({ onSave, onClose }) {
  const [sessionName, setSessionName] = useState('');
  const [houseRulesMode, setHouseRulesMode] = useState('fair'); // 'advantage' | 'fair' | 'unfair' | 'rigged'
  const [soloBankroll, setSoloBankroll] = useState(String(DEFAULT_STARTING_BANKROLL));
  const [error, setError] = useState('');

  const handleLaunch = () => {
    setError('');

    const bankrollNum = parseBankrollInput(soloBankroll);
    if (!bankrollNum || bankrollNum <= 0) {
      setError('Please enter a valid starting bankroll.');
      return;
    }

    onSave({
      mode: 'single',
      name: sessionName.trim() || undefined,
      startingBankroll: bankrollNum,
      houseRulesMode,
    });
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
                  title: 'Advantage vs Fair vs Unfair vs Rigged House Rules',
                  body: 'Advantage: Player-edge rules (4-deck BJ w/ Hi-Lo count & 5-Card Charlie, No-Zero Roulette w/ 2% win bonus, 1:1 Banker & 3:2 Natural 9 Baccarat, Joker Video Poker, etc.). Fair: Standard player-friendly casino rules. Unfair: Worse payouts (6:5 BJ, Double 0 Roulette, 8:1 Tie, Crapless Craps). Rigged: Extreme house edge.',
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
            placeholder="e.g. High Roller VIP"
            className="w-full rounded-lg bg-[#15181d] border border-[#2a2f37] px-3.5 py-2 text-white text-sm focus:outline-none focus:border-[#4a5a4a] placeholder:text-slate-500"
          />
        </div>

        {/* House Rules Selector */}
        <div className="flex flex-wrap items-center gap-4 mb-5">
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
                    ? 'UTH (check the flop, 2x on the turn), 3 Card Poker (1 dealer card exposed), Pai Gow (player wins copies), Mississippi Stud (10s win), Let It Ride (8s+ win).'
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
