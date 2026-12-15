import React from 'react';
import { Lightbulb } from 'lucide-react';
import { useHelpMode } from '@/lib/appSettings';

/** Help Mode hint bar. Renders nothing unless Help Mode is on in Settings and a hint is supplied. */
export default function HelpHintBanner({ hint }) {
  const helpMode = useHelpMode();
  if (!helpMode || !hint) return null;
  return (
    <div className="w-full max-w-3xl mx-auto px-3 py-2 rounded-xl bg-sky-950/80 border border-sky-500/60 text-sky-100 text-xs sm:text-sm shadow-lg flex items-start gap-2">
      <Lightbulb size={16} className="shrink-0 mt-0.5 text-amber-300" />
      <div>
        {hint.action && <span className="font-black text-amber-300">{hint.action}: </span>}
        <span>{hint.reason || hint.text}</span>
        {hint.holdLabel && <span className="block text-[11px] text-sky-300 mt-0.5">{hint.holdLabel}</span>}
      </div>
    </div>
  );
}
