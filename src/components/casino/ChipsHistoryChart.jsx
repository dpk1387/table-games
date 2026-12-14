import React, { useId, useState } from 'react';
import {
  DEFAULT_STARTING_BANKROLL,
  normalizeChipHistory,
  formatBankroll,
  formatCurrency,
  computeNiceYAxis,
} from '@/lib/casinoSessionStore';

function formatAxisChipLabel(val) {
  return Math.abs(val) >= 100000 ? formatCurrency(val) : formatBankroll(val);
}

export default function ChipsHistoryChart({
  history,
  initialBankroll = DEFAULT_STARTING_BANKROLL,
  currentBankroll = DEFAULT_STARTING_BANKROLL,
  roundsPlayed = 0,
  compact = false,
  theme = 'emerald',
}) {
  const [hoveredIdx, setHoveredIdx] = useState(/** @type {number | null} */ (null));
  const rawUid = useId();
  const safeUid = rawUid.replace(/[^a-zA-Z0-9_-]/g, '');

  const points = normalizeChipHistory(history, initialBankroll, currentBankroll);
  const startVal = points[0] ?? initialBankroll;
  const endVal = points[points.length - 1] ?? currentBankroll;
  const startRound = Math.max(0, (roundsPlayed || 0) - (points.length - 1));

  const minRaw = Math.min(...points, initialBankroll);
  const maxRaw = Math.max(...points, initialBankroll);
  const { minY, yRange, ticks: niceTicks } = computeNiceYAxis(minRaw, maxRaw, { clampZero: true });

  const width = 520;
  const height = compact ? 135 : 185;
  const padLeft = 58;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getX = (idx) => {
    if (points.length <= 1) return padLeft + plotW / 2;
    return padLeft + (idx / (points.length - 1)) * plotW;
  };
  const getY = (val) => padTop + (1 - (val - minY) / yRange) * plotH;

  const coords = points.map((val, idx) => ({
    idx,
    round: startRound + idx,
    val,
    x: getX(idx),
    y: getY(val),
  }));

  const polyPoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `M ${coords[0].x.toFixed(1)},${(padTop + plotH).toFixed(1)} L ${coords
          .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
          .join(' L ')} L ${coords[coords.length - 1].x.toFixed(1)},${(padTop + plotH).toFixed(1)} Z`
      : '';

  const isPositive = endVal >= startVal;
  const strokeColor = isPositive ? '#34d399' : '#fb7185';
  const gradId = `chipGrad-${safeUid}-${isPositive ? 'up' : 'dn'}`;

  const yTicks = niceTicks.map((val) => ({ val, y: getY(val) }));

  const xTickIndices =
    points.length <= 1
      ? [0]
      : points.length <= 3
      ? [0, points.length - 1]
      : [0, Math.floor((points.length - 1) / 2), points.length - 1];

  const baseLineY = getY(initialBankroll);
  const activeCoord =
    hoveredIdx !== null && coords[hoveredIdx] ? coords[hoveredIdx] : coords[coords.length - 1];
  const activePrevVal = activeCoord
    ? activeCoord.idx > 0
      ? coords[activeCoord.idx - 1].val
      : activeCoord.val
    : initialBankroll;
  const activeNetFromStart = activeCoord ? activeCoord.val - initialBankroll : 0;
  const activeDelta = activeCoord ? activeCoord.val - activePrevVal : 0;
  const formatSigned = (val) =>
    val === 0
      ? formatBankroll(0)
      : val > 0
        ? `+${formatBankroll(val)}`
        : `-${formatBankroll(Math.abs(val))}`;

  // Snap to the nearest x-axis point, whether or not the cursor is on the line itself.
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
    if (points.length <= 1) {
      setHoveredIdx(0);
      return;
    }
    const idx = Math.round(t * (points.length - 1));
    setHoveredIdx(Math.min(points.length - 1, Math.max(0, idx)));
  };

  const isSlate = theme === 'slate';
  const containerCls = isSlate
    ? 'bg-[#181d27] p-4 rounded-xl border border-slate-800 space-y-2 font-sans'
    : 'bg-[#06180c] p-3 rounded-2xl border border-emerald-700/60 space-y-2 font-sans';
  const gridColor = isSlate ? '#1e293b' : '#134e2a';
  const axisColor = isSlate ? '#334155' : '#1f6f3e';
  const dotStroke = isSlate ? '#181d27' : '#06180c';

  return (
    <div className={containerCls}>
      <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
        <span className={`font-bold uppercase tracking-wider text-[11px] ${isSlate ? 'text-emerald-300' : 'text-amber-300 font-black'}`}>
          Chips Over Time
        </span>
        {activeCoord && (
          <div className="flex items-center gap-1.5 text-[11px] tabular-nums">
            <span className="text-slate-400">Game #{activeCoord.round}</span>
            <span className="font-black text-white">{formatBankroll(activeCoord.val)}</span>
            <span
              className={
                activeNetFromStart > 0
                  ? 'text-emerald-400 font-semibold'
                  : activeNetFromStart < 0
                    ? 'text-rose-400 font-semibold'
                    : 'text-slate-400 font-semibold'
              }
            >
              ({formatSigned(activeNetFromStart)})
            </span>
            <span
              className={
                activeDelta > 0
                  ? 'text-emerald-400 font-semibold'
                  : activeDelta < 0
                    ? 'text-rose-400 font-semibold'
                    : 'text-slate-400 font-semibold'
              }
            >
              {formatSigned(activeDelta)}
            </span>
          </div>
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
                {formatAxisChipLabel(tick.val)}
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
            const renderHitTarget = coords.length <= 60;
            if (!showDot && !renderHitTarget) return null;
            return (
              <g key={c.idx}>
                {showDot && (
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={c.idx === hoveredIdx ? 4.5 : coords.length <= 15 ? 3.5 : 2.5}
                    fill={c.idx === hoveredIdx ? '#fbbf24' : strokeColor}
                    stroke={dotStroke}
                    strokeWidth="1.2"
                    pointerEvents="none"
                  />
                )}
                {renderHitTarget && (
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r="10"
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(c.idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    onClick={() => setHoveredIdx(c.idx)}
                  />
                )}
              </g>
            );
          })}

          {activeCoord && (
            <line
              x1={activeCoord.x}
              y1={padTop}
              x2={activeCoord.x}
              y2={padTop + plotH}
              stroke={dotStroke === '#181d27' ? '#64748b' : '#86efac'}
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
                {c.round}
              </text>
            );
          })}
          <rect
            x={padLeft}
            y={padTop}
            width={plotW}
            height={plotH}
            fill="transparent"
            className="cursor-crosshair"
            onMouseMove={handlePlotMove}
            onClick={handlePlotMove}
            onMouseLeave={() => setHoveredIdx(null)}
          />
        </svg>
      </div>

      <div className="flex items-center justify-between text-[10px] text-slate-400 px-1 tabular-nums">
        <span>
          Start: <strong className="text-slate-200">{formatBankroll(initialBankroll)}</strong>
        </span>
        <span>
          Peak: <strong className="text-emerald-400">{formatBankroll(Math.max(...points))}</strong>
        </span>
        <span>
          Low: <strong className="text-rose-400">{formatBankroll(Math.min(...points))}</strong>
        </span>
        <span>
          X: <strong className="text-emerald-300">Games Played</strong>
        </span>
      </div>
    </div>
  );
}
