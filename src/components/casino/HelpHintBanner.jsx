import { Lightbulb } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useAppSettings } from '@/lib/appSettings';

// Rendered through a portal in a fixed overlay so showing/hiding a hint never
// changes page layout — the felt and controls stay exactly where they were.
export default function HelpHintBanner({ hint }) {
  const { helpMode } = useAppSettings();
  if (!helpMode || !hint) return null;

  return createPortal(
    <div className="fixed top-[4.5rem] right-3 z-[160] w-[min(92vw,22rem)] pointer-events-none px-3 py-2 rounded-xl bg-sky-950/90 backdrop-blur border border-sky-500/60 text-sky-100 text-xs sm:text-sm shadow-2xl flex items-start gap-2">
      <Lightbulb size={16} className="shrink-0 mt-0.5 text-amber-300" />
      <div className="min-w-0">
        <span className="font-black text-amber-300">{hint.action}</span>
        {hint.reason ? <span className="text-sky-100/90"> — {hint.reason}</span> : hint.text ? <span className="text-sky-100/90"> — {hint.text}</span> : null}
        {hint.holdLabel ? <div className="mt-0.5 text-[11px] font-bold uppercase tracking-wide text-sky-300">Hold: {hint.holdLabel}</div> : null}
        {typeof hint.ev === 'number' ? (
          <div className="mt-1 text-[11px] leading-snug">
            <span className={`font-black ${hint.ev >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>EV ≈ {hint.ev >= 0 ? '+' : ''}{hint.ev.toFixed(2)}u{typeof hint.evBet === 'number' && hint.evBet > 0 ? ` (${hint.ev * hint.evBet >= 0 ? '+' : ''}${(hint.ev * hint.evBet).toLocaleString('en-US', { maximumFractionDigits: 1 })} chips)` : ''}</span>
            {hint.whyEv ? <span className="text-sky-200/80"> — {hint.whyEv}</span> : null}
          </div>
        ) : hint.whyEv ? (
          <div className="mt-1 text-[11px] leading-snug text-sky-200/80">{hint.whyEv}</div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
