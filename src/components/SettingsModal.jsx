import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Settings, X, Download, Upload, Lightbulb } from 'lucide-react';
import { useAppSettings, saveAppSettings, collectSaveData, applySaveData } from '@/lib/appSettings';

/**
 * Self-contained settings button + modal. Drop <SettingsButton /> anywhere.
 * Holds the Help Mode toggle and save-data export/import. Settings persist
 * in localStorage; Help Mode is OFF by default.
 */
export default function SettingsButton({ compact = false }) {
  const [open, setOpen] = useState(false);
  const settings = useAppSettings();
  const fileRef = useRef(null);
  const [message, setMessage] = useState('');

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(collectSaveData(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `table-games-save-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage('Save file downloaded.');
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((text) => {
      try {
        applySaveData(JSON.parse(text));
        setMessage('Save imported — reloading…');
        setTimeout(() => window.location.reload(), 600);
      } catch (err) {
        setMessage(err.message || 'That file could not be imported.');
      }
    });
    e.target.value = '';
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Settings"
        aria-label="Settings"
        className={`inline-flex items-center gap-1.5 rounded-lg border border-stone-600 bg-black/40 text-stone-200 hover:bg-black/60 hover:text-amber-300 transition-colors font-bold ${compact ? 'p-1.5 text-[11px]' : 'px-2.5 py-1.5 text-xs'}`}
      >
        <Settings size={14} /> {!compact && 'Settings'}
        {settings.helpMode && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" title="Help Mode is on" />}
      </button>

      {open &&
        createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 backdrop-blur-md p-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl border-2 border-stone-600 bg-[#171310] text-stone-100 shadow-2xl p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-black font-serif tracking-wide text-amber-300">Settings</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close settings" className="p-1 rounded-lg hover:bg-white/10"><X size={18} /></button>
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-amber-700/60 bg-amber-950/30 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={!!settings.helpMode}
                onChange={(e) => saveAppSettings({ helpMode: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-amber-400"
              />
              <span>
                <span className="flex items-center gap-1.5 font-black text-amber-200"><Lightbulb size={15} /> Help Mode</span>
                <span className="block text-xs text-stone-300 mt-1">
                  Shows a hint bar on supported games: basic-strategy advice in blackjack (hit / stand / double / split
                  with the reason), recommended holds in Video Poker, and call/fold advice in Casino Hold'em.
                  Off by default — the tables play exactly the same without it.
                </span>
              </span>
            </label>

            <div className="mt-4 rounded-xl border border-stone-700 p-3">
              <div className="font-black text-sm mb-1">Deck colours</div>
              <p className="text-xs text-stone-400 mb-3">
                Two-colour is the classic red/black deck. Four-colour gives every suit its own colour —
                diamonds blue, clubs green — so suits are easier to tell apart at a glance.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => saveAppSettings({ deckColors: '2' })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black border ${settings.deckColors !== '4' ? 'bg-amber-400 text-black border-amber-400' : 'border-stone-600 hover:bg-white/10'}`}
                >
                  2 colours <span className="text-red-500">♥</span><span className="text-blue-500">♦</span><span className="text-slate-950">♠</span><span className="text-green-600">♣</span>
                </button>
                <button
                  type="button"
                  onClick={() => saveAppSettings({ deckColors: '4' })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black border ${settings.deckColors === '4' ? 'bg-amber-400 text-black border-amber-400' : 'border-stone-600 hover:bg-white/10'}`}
                >
                  4 colours <span className="text-red-500">♥</span><span className="text-blue-500">♦</span><span className="text-slate-950">♠</span><span className="text-green-600">♣</span>
                </button>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-stone-700 p-3">
              <div className="font-black text-sm mb-1">Accessibility</div>
              <p className="text-xs text-stone-400 mb-3">Applies everywhere straight away and is remembered on this device.</p>
              <div className="flex flex-col gap-2">
                {[
                  ['largeText', 'Large text', 'Scales the whole interface up so ranks, bets and banners are easier to read.'],
                  ['highContrast', 'High contrast', 'Brightens muted text and table borders against the dark felt.'],
                  ['colorblindDeck', 'Colourblind-friendly deck', 'Uses an orange / blue / green / purple suit palette that stays distinct under red-green colour blindness. Overrides the deck-colour choice for cards.'],
                  ['reduceMotion', 'Reduce motion', 'Nearly stops card-deal and flip animations (they still finish instantly so the game state stays clear).'],
                ].map(([key, label, desc]) => (
                  <label key={key} className="flex items-start gap-3 rounded-lg border border-stone-700/70 p-2.5 cursor-pointer hover:bg-white/5">
                    <input type="checkbox" checked={!!settings[key]} onChange={(e) => saveAppSettings({ [key]: e.target.checked })} className="mt-0.5 h-4 w-4 accent-amber-400" />
                    <span>
                      <span className="block text-sm font-bold text-stone-100">{label}</span>
                      <span className="block text-xs text-stone-400 mt-0.5">{desc}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-stone-700 p-3">
              <div className="font-black text-sm mb-1">Your save data</div>
              <p className="text-xs text-stone-400 mb-3">
                Sessions, challenge results and your Heist run live in this browser. Export a backup file, or import
                one from another browser/device.
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={handleExport} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-400 text-black text-xs font-black hover:bg-amber-300">
                  <Download size={14} /> Export save
                </button>
                <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-600 text-xs font-black hover:bg-white/10">
                  <Upload size={14} /> Import save
                </button>
                <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleImport} />
              </div>
              {message && <div className="text-xs text-amber-200 mt-2">{message}</div>}
            </div>

            <p className="text-[11px] text-stone-500 mt-4">
              Tip: you can also install the game as an app from your browser menu ("Install app" / "Add to Home Screen") — it then works offline.
            </p>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
