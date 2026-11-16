import re

file_path = "src/pages/CasinoGames.jsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Fix null property accesses on baccaratSideResults
content = content.replace("{baccaratSideResults.pairs && (", "{baccaratSideResults?.pairs && (")
content = content.replace("{baccaratSideResults.dragon && (", "{baccaratSideResults?.dragon && (")
content = content.replace("{baccaratSideResults.bigSmall && (", "{baccaratSideResults?.bigSmall && (")

# 2. Add mpPendingRouletteResults state
if "mpPendingRouletteResults" not in content:
    content = content.replace(
        "const [rouletteResultBanner, setRouletteResultBanner] = useState(null);",
        "const [rouletteResultBanner, setRouletteResultBanner] = useState(null);\n  const [mpPendingRouletteResults, setMpPendingRouletteResults] = useState(null);"
    )

# 3. Update handleSpinRoulette multiplayer finish
target_spin_mp = "updateMpRoundSettlement(roundResultsList);"
# In handleSpinRoulette setTimeout callback:
# Find the exact lines in handleSpinRoulette
old_roulette_mp_finish = """          updateMpRoundSettlement(roundResultsList);
        }, 3500);
        return;
      }"""

new_roulette_mp_finish = """          setMpPendingRouletteResults(roundResultsList);
          setRouletteResultBanner({
            type: 'mp_ready',
            text: `Winning Number: ${winningNum} (${isRedNumber(winningNum) ? 'Red' : winningNum === 0 ? 'Green' : 'Black'})`,
            results: roundResultsList
          });
        }, 3500);
        return;
      }"""

if old_roulette_mp_finish in content:
    content = content.replace(old_roulette_mp_finish, new_roulette_mp_finish)
else:
    print("WARNING: Could not find old_roulette_mp_finish exact string match!")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Initial python updates applied successfully.")
