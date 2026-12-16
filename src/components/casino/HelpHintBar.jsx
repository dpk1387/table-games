import { createContext, useCallback, useContext, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { useAppSettings } from '@/lib/appSettings';

// Hints are rendered by each game with <HelpHintBanner hint={...} />. The
// banner no longer floats over the table: it pushes its hint into this
// context and the shell renders it in a reserved strip above the game area,
// so it can never cover a paytable or the felt.
export const SetHintContext = createContext(() => {});
const HintContext = createContext(null);

function sameHint(a, b) {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

export function HelpHintProvider({ children }) {
  const [hint, setHintState] = useState(null);
  const setHint = useCallback((next) => {
    setHintState((prev) => (sameHint(prev, next) ? prev : next || null));
  }, []);

  return (
    <SetHintContext.Provider value={setHint}>
      <HintContext.Provider value={hint}>{children}</HintContext.Provider>
    </SetHintContext.Provider>
  );
}

export function HelpHintSlot() {
  const { helpMode } = useAppSettings();
  const hint = useContext(HintContext);
  if (!helpMode) return null;

  return (
    <div
      aria-live="polite"
      className="max-w-6xl mx-auto w-full mb-2 min-h-[3.75rem] flex items-center px-3 py-2 rounded-2xl border border-sky-500/50 bg-sky-950/70 text-sky-100 text-xs sm:text-sm shadow-xl z-10"
    >
      {hint ? (
        <div className="flex items-start gap-2 w-full">
          <Lightbulb size={16} className="shrink-0 mt-0.5 text-amber-300" />
          <div className="min-w-0 flex-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
            <span>
              <span className="font-black text-amber-300">{hint.action}</span>
              {hint.reason ? <span className="text-sky-100/90"> — {hint.reason}</span> : hint.text ? <span className="text-sky-100/90"> — {hint.text}</span> : null}
            </span>
            {hint.holdLabel ? (
              <span className="text-[11px] font-bold uppercase tracking-wide text-sky-300">Hold: {hint.holdLabel}</span>
            ) : null}
            {typeof hint.ev === 'number' ? (
              <span className="text-[11px] leading-snug">
                <span className={`font-black ${hint.ev >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                  EV ≈ {hint.ev >= 0 ? '+' : ''}
                  {hint.ev.toFixed(2)}u
                  {typeof hint.evBet === 'number' && hint.evBet > 0
                    ? ` (${hint.ev * hint.evBet >= 0 ? '+' : ''}${(hint.ev * hint.evBet).toLocaleString('en-US', { maximumFractionDigits: 1 })} chips)`
                    : ''}
                </span>
                {hint.whyEv ? <span className="text-sky-200/80"> — {hint.whyEv}</span> : null}
              </span>
            ) : hint.whyEv ? (
              <span className="text-[11px] leading-snug text-sky-200/80">{hint.whyEv}</span>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 w-full text-sky-300/70 text-[11px] sm:text-xs font-bold">
          <Lightbulb size={14} className="shrink-0 text-amber-300/70" />
          Help Mode is on — strategy tips appear here as you play.
        </div>
      )}
    </div>
  );
}
