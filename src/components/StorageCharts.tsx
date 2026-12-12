import { useState } from 'react';
import type { HistoryPoint, WatchedFolder } from '../data/sampleStorageData';

interface StorageTrendChartProps {
  history: HistoryPoint[];
  selectedDrive: 'ALL' | 'C:' | 'D:' | 'E:';
  totalCapacityGb: number;
  dailyRateGb: number;
  height?: number;
  showForecast?: boolean;
}

export function StorageTrendChart({
  history,
  selectedDrive,
  totalCapacityGb,
  dailyRateGb,
  height = 250,
  showForecast = true,
}: StorageTrendChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const getValue = (pt: HistoryPoint) => {
    if (selectedDrive === 'C:') return pt.cUsedGb;
    if (selectedDrive === 'D:') return pt.dUsedGb;
    if (selectedDrive === 'E:') return pt.eUsedGb;
    return pt.usedGb;
  };

  const historicalPoints = history.map((pt) => ({
    label: pt.dateLabel,
    value: getValue(pt),
    isForecast: false,
  }));

  const forecastCount = showForecast ? 7 : 0;
  const lastPoint = historicalPoints[historicalPoints.length - 1];
  const forecastPoints: { label: string; value: number; isForecast: boolean }[] = [];

  if (showForecast && lastPoint) {
    const baseDate = new Date();
    for (let i = 1; i <= forecastCount; i++) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + i);
      forecastPoints.push({
        label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        value: Math.min(totalCapacityGb, Number((lastPoint.value + dailyRateGb * i).toFixed(1))),
        isForecast: true,
      });
    }
  }

  const allPoints = [...historicalPoints, ...forecastPoints];
  const values = allPoints.map((p) => p.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const pad = Math.max(8, (rawMax - rawMin) * 0.2);
  const minVal = Math.max(0, Math.floor(rawMin - pad));
  const maxVal = Math.min(totalCapacityGb * 1.05, Math.ceil(rawMax + pad));
  const span = Math.max(1, maxVal - minVal);

  const svgWidth = 720;
  const svgHeight = height;
  const margin = { top: 16, right: 20, bottom: 32, left: 56 };
  const plotW = svgWidth - margin.left - margin.right;
  const plotH = svgHeight - margin.top - margin.bottom;

  const getX = (idx: number) =>
    margin.left + (allPoints.length > 1 ? (idx / (allPoints.length - 1)) * plotW : plotW / 2);
  const getY = (val: number) => margin.top + plotH - ((val - minVal) / span) * plotH;

  const histEndIdx = historicalPoints.length - 1;
  const histPath = historicalPoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.value).toFixed(1)}`)
    .join(' ');

  const areaPath =
    historicalPoints.length > 0
      ? `${histPath} L ${getX(histEndIdx).toFixed(1)} ${(margin.top + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(margin.top + plotH).toFixed(1)} Z`
      : '';

  const forecastPath =
    showForecast && forecastPoints.length > 0
      ? [historicalPoints[histEndIdx], ...forecastPoints]
          .map((pt, i) => {
            const idx = histEndIdx + i;
            return `${i === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(pt.value).toFixed(1)}`;
          })
          .join(' ')
      : '';

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(minVal + span * t));
  const xLabelStep = Math.max(1, Math.floor(allPoints.length / 6));

  const activePoint = hoverIdx !== null ? allPoints[hoverIdx] : null;

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Storage usage and forecast chart"
      >
        <defs>
          <linearGradient id="sgBlueArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal Gridlines & Y-Axis Labels */}
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={margin.left}
                y1={y}
                x2={svgWidth - margin.right}
                y2={y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={margin.left - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[11px] font-mono"
              >
                {tick >= 1000 ? `${(tick / 1024).toFixed(1)}T` : `${tick}G`}
              </text>
            </g>
          );
        })}

        {/* Historical Area + Line */}
        {areaPath && <path d={areaPath} fill="url(#sgBlueArea)" />}
        {histPath && (
          <path
            d={histPath}
            fill="none"
            stroke="#0F294D"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Forecast Dashed Line */}
        {forecastPath && (
          <path
            d={forecastPath}
            fill="none"
            stroke="#2563EB"
            strokeWidth="2.2"
            strokeDasharray="6 5"
            strokeLinecap="round"
          />
        )}

        {/* Vertical divider between actual and forecast */}
        {showForecast && histEndIdx > 0 && (
          <line
            x1={getX(histEndIdx)}
            y1={margin.top}
            x2={getX(histEndIdx)}
            y2={margin.top + plotH}
            stroke="#CBD5E1"
            strokeDasharray="3 3"
            strokeWidth="1"
          />
        )}

        {/* X-Axis Labels */}
        {allPoints.map((pt, i) => {
          if (i % xLabelStep !== 0 && i !== allPoints.length - 1) return null;
          return (
            <text
              key={`${pt.label}-${i}`}
              x={getX(i)}
              y={svgHeight - 8}
              textAnchor="middle"
              className={`text-[11px] font-mono ${pt.isForecast ? 'fill-blue-600' : 'fill-slate-500'}`}
            >
              {pt.label}
            </text>
          );
        })}

        {/* Hover Target Columns */}
        {allPoints.map((pt, i) => {
          const colW = plotW / Math.max(1, allPoints.length);
          const x = getX(i);
          const y = getY(pt.value);
          const isHovered = hoverIdx === i;
          return (
            <g key={`hover-${i}`}>
              {isHovered && (
                <>
                  <line
                    x1={x}
                    y1={margin.top}
                    x2={x}
                    y2={margin.top + plotH}
                    stroke="#94A3B8"
                    strokeWidth="1"
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r="5"
                    fill={pt.isForecast ? '#2563EB' : '#0F294D'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                </>
              )}
              <rect
                x={x - colW / 2}
                y={margin.top}
                width={colW}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            </g>
          );
        })}
      </svg>

      {/* Hover Tooltip Banner */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 bg-[#0F294D]" />
            <span>Recorded usage</span>
          </span>
          {showForecast && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-blue-600" />
              <span>7-day forecast</span>
            </span>
          )}
        </div>
        <div className="font-mono tabular-nums text-slate-700">
          {activePoint ? (
            <span>
              {activePoint.label} ·{' '}
              <strong className="text-slate-900">{activePoint.value.toFixed(1)} GB</strong>
              {activePoint.isForecast ? ' (projected)' : ''}
            </span>
          ) : (
            <span>Hover chart points to inspect daily storage</span>
          )}
        </div>
      </div>
    </div>
  );
}

interface FolderComparisonChartProps {
  folders: WatchedFolder[];
}

export function FolderComparisonChart({ folders }: FolderComparisonChartProps) {
  const sorted = [...folders].sort((a, b) => b.usedGb - a.usedGb).slice(0, 6);
  const maxScale = Math.max(...sorted.map((f) => Math.max(f.usedGb, f.limitGb)), 50);

  return (
    <div className="space-y-4">
      {sorted.map((folder) => {
        const usedPct = Math.min(100, (folder.usedGb / maxScale) * 100);
        const limitPct = Math.min(100, (folder.limitGb / maxScale) * 100);
        const overLimit = folder.usedGb >= folder.limitGb;
        const ratio = (folder.usedGb / folder.limitGb) * 100;

        return (
          <div key={folder.id} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-slate-800 truncate">{folder.label}</span>
                <span className="text-slate-400 hidden sm:inline truncate font-mono">
                  {folder.driveLetter}
                </span>
              </div>
              <div className="font-mono tabular-nums text-slate-600 shrink-0">
                <span className={overLimit ? 'font-semibold text-red-600' : 'font-semibold text-slate-900'}>
                  {folder.usedGb.toFixed(1)} GB
                </span>
                <span className="text-slate-400"> / {folder.limitGb.toFixed(0)} GB limit</span>
              </div>
            </div>

            <div className="relative h-3 w-full rounded bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded transition-all duration-300 ${
                  overLimit
                    ? 'bg-red-600'
                    : ratio >= 85
                      ? 'bg-amber-500'
                      : 'bg-[#1D4ED8]'
                }`}
                style={{ width: `${usedPct}%` }}
              />
              {/* Limit Marker Line */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-slate-900/70"
                style={{ left: `${limitPct}%` }}
                title={`Custom limit: ${folder.limitGb} GB`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
