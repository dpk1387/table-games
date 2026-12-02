// Tailwind classes per game accent so a challenge card matches its game's menu tile.
export const CHALLENGE_ACCENTS = {
  emerald: { border: 'border-emerald-700/70', bg: 'bg-[#0a2215]', text: 'text-emerald-100', sub: 'text-emerald-300/70', bar: 'bg-emerald-500', chip: 'bg-emerald-900/70 text-emerald-100' },
  blue: { border: 'border-blue-800', bg: 'bg-[#0a1330]', text: 'text-blue-100', sub: 'text-blue-300/70', bar: 'bg-blue-500', chip: 'bg-blue-900/70 text-blue-100' },
  orange: { border: 'border-orange-900', bg: 'bg-[#23120a]', text: 'text-orange-100', sub: 'text-orange-300/70', bar: 'bg-orange-500', chip: 'bg-orange-900/70 text-orange-100' },
  tealDark: { border: 'border-teal-700', bg: 'bg-[#05211d]', text: 'text-teal-100', sub: 'text-teal-200/70', bar: 'bg-teal-500', chip: 'bg-teal-900/70 text-teal-100' },
  slate: { border: 'border-slate-700', bg: 'bg-[#202326]', text: 'text-slate-100', sub: 'text-slate-300/70', bar: 'bg-slate-400', chip: 'bg-slate-800 text-slate-100' },
  purple: { border: 'border-purple-900', bg: 'bg-[#160a24]', text: 'text-purple-100', sub: 'text-purple-300/70', bar: 'bg-purple-500', chip: 'bg-purple-900/70 text-purple-100' },
  red: { border: 'border-red-900', bg: 'bg-[#1d080b]', text: 'text-red-100', sub: 'text-red-300/70', bar: 'bg-red-500', chip: 'bg-red-900/70 text-red-100' },
  rose: { border: 'border-rose-900', bg: 'bg-[#1c070c]', text: 'text-rose-100', sub: 'text-rose-300/70', bar: 'bg-rose-500', chip: 'bg-rose-900/70 text-rose-100' },
  violet: { border: 'border-violet-900', bg: 'bg-[#150826]', text: 'text-violet-100', sub: 'text-violet-300/70', bar: 'bg-violet-500', chip: 'bg-violet-900/70 text-violet-100' },
  amber: { border: 'border-amber-900', bg: 'bg-[#1a1306]', text: 'text-amber-100', sub: 'text-amber-300/70', bar: 'bg-amber-400', chip: 'bg-amber-900/70 text-amber-100' },
  indigo: { border: 'border-indigo-900', bg: 'bg-[#0b0d24]', text: 'text-indigo-100', sub: 'text-indigo-300/70', bar: 'bg-indigo-500', chip: 'bg-indigo-900/70 text-indigo-100' },
  cyan: { border: 'border-cyan-900', bg: 'bg-[#0b1c2b]', text: 'text-cyan-100', sub: 'text-cyan-300/70', bar: 'bg-cyan-500', chip: 'bg-cyan-900/70 text-cyan-100' },
  sky: { border: 'border-sky-900', bg: 'bg-[#051a24]', text: 'text-sky-100', sub: 'text-sky-300/70', bar: 'bg-sky-500', chip: 'bg-sky-900/70 text-sky-100' },
};

export const accentOf = (name) => CHALLENGE_ACCENTS[name] || CHALLENGE_ACCENTS.emerald;
