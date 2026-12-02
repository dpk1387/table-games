import React, { useId, useState } from 'react';
import {
  GAME_KEYS,
  normalizeGameHistory,
  normalizeGameStats,
  formatBankroll,
  formatCurrency,
  computeNiceYAxis,
} from '@/lib/casinoSessionStore';
import { GAME_DISPLAY_NAMES } from '@/lib/casino/tiers';

function formatSigned(val) {
  if (val === 0) return formatBankroll(0);
  return val > 0 ? `+${formatBankroll(val)}` : `-${formatBankroll(Math.abs(val))}`;
}

function formatAxisSigned(val) {
  if (val === 0) return '0';
  return Math.abs(val) >= 100000
    ? (val > 0 ? `+${formatCurrency(val)}` : `-${formatCurrency(Math.abs(val))}`)
    : formatSigned(val);
}

export default function GameProfitChart({ gameHistory, gameStats, compact = false, theme = 'slate' }) {
  const [selectedGame, setSelectedGame] = useState(/** @type {string | null} */ (null));
  const [hoveredIdx, setHoveredIdx] = useState(/** @type {number | null} */ (null));
  const rawUid = useId();
  const safeUid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');

  const history = normalizeGameHistory(gameHistory);
  const stats = normalizeGameStats(gameStats);
  const playedGames = GAME_KEYS.filter((key) => stats[key].rounds > 0);

  const activeGame = selectedGame && playedGames.includes(selectedGame) ? selectedGame : playedGames[0] || null;
  const nets = activeGame ? history[activeGame] || [] : [];

  // Cumulative profit/loss: point 0 is the start of the session, so x = games played.
  const values = [0];
  nets.forEach((net) => values.push(values[values.length - 1] + net));
  const rounds = nets.length;

  const minRaw = Math.min(0, ...values);
  const maxRaw = Math.max(0, ...values);
  const { minY, yRange, ticks: niceTicks } = computeNiceYAxis(minRaw, maxRaw, { clampZero: false });

  const width = 520;
  const height = compact ? 150 : 195;
  const padLeft = 58;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getX = (idx) => (values.length <= 1 ? padLeft + plotW / 2 : padLeft + (idx / (values.length - 1)) * plotW);
  const getY = (val) => padTop + (1 - (val - minY) / yRange) * plotH;

  const coords = values.map((val, idx) => ({ idx, val, x: getX(idx), y: getY(val) }));
  const polyPoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `M ${coords[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)} L ${coords
          .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
          .join(' L ')} L ${coords[coords.length - 1].x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`
      : '';

  const total = values[values.length - 1];
  const strokeColor = total >= 0 ? '#34d399' : '#fb7185';
  const gradId = `gameProfitGrad-${safeUid}-${total >= 0 ? 'up' : 'dn'}`;

  const yTicks = niceTicks.map((val) => ({ val, y: getY(val) }));

  const xTickIndices =
    values.length <= 1
      ? [0]
      : values.length <= 3
      ? [0, values.length - 1]
      : [0, Math.floor((values.length - 1) / 2), values.length - 1];

  const baseLineY = getY(0);
  const activeCoord = hoveredIdx !== null && coords[hoveredIdx] ? coords[hoveredIdx] : null;
  const activeDelta = activeCoord ? (activeCoord.idx > 0 ? values[activeCoord.idx] - values[activeCoord.idx - 1] : 0) : 0;

  const handlePlotMove = (event) => {
    const svg = event.currentTarget.ownerSVGElement;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return;
    const xView = ((event.clientX - rect.left) / rect.width) * width;
    const t = (xView - padLeft) / plotW;
    if (t < -0.04 || t > 1.04) {
      setHoveredIdx(null);
      return;
    }
    if (values.length <= 1) {
      setHoveredIdx(0);
      return;
    }
    const idx = Math.round(t * (values.length - 1));
    setHoveredIdx(Math.min(values.length - 1, Math.max(0, idx)));
  };

  const isSlate = theme === 'slate';
  const containerCls = isSlate
    ? 'bg-[#181d27] p-4 rounded-xl border border-slate-800 space-y-2 font-sans'
    : 'bg-[#0e0404] p-3 rounded-2xl border border-rose-900/60 space-y-2 font-sans';
  const gridColor = isSlate ? '#1e293b' : '#3f1d1d';
  const axisColor = isSlate ? '#334155' : '#7f1d1d';
  const dotStroke = isSlate ? '#181d27' : '#0e0404';
  const labelColor = isSlate ? 'text-emerald-300' : 'text-rose-300';

  return (
    <div className={containerCls}>
      <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
        <span className={`font-bold uppercase tracking-wider text-[11px] ${labelColor}`}>Game Profit</span>
        {playedGames.length > 0 && (
          <select
            value={activeGame || ''}
            onChange={(e) => {
              setSelectedGame(e.target.value);
              setHoveredIdx(null);
            }}
            className="bg-black/40 border border-slate-600 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-200 cursor-pointer"
          >
            {playedGames.map((key) => (
              <option key={key} value={key}>
                {GAME_DISPLAY_NAMES[key] || key}
              </option>
            ))}
          </select>
        )}
      </div>

      {playedGames.length === 0 ? (
        <div className="text-[11px] text-slate-400 py-6 text-center">No games played in this session.</div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
            <span className="text-slate-400">
              {activeCoord ? `Game #${activeCoord.idx}` : `${rounds} round${rounds === 1 ? '' : 's'}`}
            </span>
            {activeCoord ? (
              <div className="flex items-center gap-2">
                <span className={activeDelta >= 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                  {formatSigned(activeDelta)}
                </span>
                <span className="font-black text-white">{formatSigned(activeCoord.val)}</span>
              </div>
            ) : (
              <span className={`font-black ${total >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{formatSigned(total)}</span>
            )}
          </div>

          <div className="w-full overflow-hidden">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto select-none">
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={strokeColor} stopOpacity="0.32" />
                  <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {yTicks.map((tick, ti) => (
                <g key={ti}>
                  <line
                    x1={padLeft}
                    y1={tick.y}
                    x2={width - padRight}
                    y2={tick.y}
                    stroke={gridColor}
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padLeft - 6}
                    y={tick.y + 3}
                    textAnchor="end"
                    fill="#94a3b8"
                    fontSize="10"
                    fontFamily="'Inter', system-ui, sans-serif"
                    className="tabular-nums"
                  >
                    {formatAxisSigned(tick.val)}
                  </text>
                </g>
              ))}

              <line
                x1={padLeft}
                y1={baseLineY}
                x2={width - padRight}
                y2={baseLineY}
                stroke="#fbbf24"
                strokeOpacity="0.45"
                strokeWidth="1"
                strokeDasharray="4 4"
              />

              <line x1={padLeft} y1={padTop} x2={padLeft} y2={padTop + plotH} stroke={axisColor} strokeWidth="1" />
              <line x1={padLeft} y1={padTop + plotH} x2={width - padRight} y2={padTop + plotH} stroke={axisColor} strokeWidth="1" />

              {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}

              {coords.length > 1 && (
                <polyline
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polyPoints}
                />
              )}

              {coords.map((c) => {
                const showDot = coords.length <= 40 || c.idx === hoveredIdx || c.idx === coords.length - 1;
                if (!showDot && c.idx !== activeCoord?.idx) return null;
                return (
                  <circle
                    key={c.idx}
                    cx={c.x}
                    cy={c.y}
                    r={c.idx === hoveredIdx ? 4.5 : coords.length <= 15 ? 3.5 : 2.5}
                    fill={c.idx === hoveredIdx ? '#fbbf24' : strokeColor}
                    stroke={dotStroke}
                    strokeWidth="1.2"
                  />
                );
              })}

              {activeCoord && (
                <line
                  x1={activeCoord.x}
                  y1={padTop}
                  x2={activeCoord.x}
                  y2={padTop + plotH}
                  stroke={isSlate ? '#64748b' : '#fda4af'}
                  strokeOpacity="0.35"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                  pointerEvents="none"
                />
              )}

              {xTickIndices.map((idx) => {
                const c = coords[idx];
                if (!c) return null;
                return (
                  <text
                    key={idx}
                    x={c.x}
                    y={height - 6}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="10"
                    fontFamily="'Inter', system-ui, sans-serif"
                    className="tabular-nums"
                  >
                    {c.idx}
                  </text>
                );
              })}

              <rect
                x={padLeft}
                y={padTop}
                width={plotW}
                height={plotH}
                fill="transparent"
                onMouseMove={handlePlotMove}
                onMouseLeave={() => setHoveredIdx(null)}
              />
            </svg>
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-400 px-1 tabular-nums">
            <span>
              Rounds: <strong className="text-slate-200">{rounds}</strong>
            </span>
            <span>
              Best: <strong className="text-emerald-400">{formatSigned(Math.max(...values))}</strong>
            </span>
            <span>
              Worst: <strong className="text-rose-400">{formatSigned(Math.min(...values))}</strong>
            </span>
            <span>
              X: <strong className="text-emerald-300">Games Played</strong>
            </span>
          </div>
        </>
      )}
    </div>
  );
}
