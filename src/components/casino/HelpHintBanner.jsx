import { useContext, useEffect } from 'react';
import { useAppSettings } from '@/lib/appSettings';
import { SetHintContext } from './HelpHintBar';

// Registers the current hint with the shell's HelpHintSlot (see HelpHintBar).
// Renders nothing itself so the hint can never cover the table or paytables.
export default function HelpHintBanner({ hint }) {
  const { helpMode } = useAppSettings();
  const setHint = useContext(SetHintContext);
  const active = helpMode ? hint : null;

  useEffect(() => {
    setHint(active);
  });

  useEffect(() => () => setHint(null), [setHint]);

  return null;
}
