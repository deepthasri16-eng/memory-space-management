import { useState } from 'react';
import type { DriveInfo, HistoryPoint, WatchedFolder } from '../data/sampleStorageData';
import { computePrediction, formatGb } from '../data/sampleStorageData';
import { FolderComparisonChart, StorageTrendChart } from './StorageCharts';

interface AnalyticsViewProps {
  drives: DriveInfo[];
  folders: WatchedFolder[];
  history: HistoryPoint[];
  warningThresholdPct: number;
}

export function AnalyticsView({
  drives,
  folders,
  history,
  warningThresholdPct,
}: AnalyticsViewProps) {
  const [driveFilter, setDriveFilter] = useState<'ALL' | 'C:' | 'D:' | 'E:'>('ALL');
  const [timeframe, setTimeframe] = useState<7 | 14 | 30>(30);

  const selectedDrive = drives.find((d) => d.letter === driveFilter);
  const totalGb = selectedDrive
    ? selectedDrive.totalGb
    : drives.reduce((s, d) => s + d.totalGb, 0);
  const usedGb = selectedDrive
    ? selectedDrive.usedGb
    : drives.reduce((s, d) => s + d.usedGb, 0);
  const dailyRate = selectedDrive
    ? selectedDrive.dailyGrowthGb
    : drives.reduce((s, d) => s + d.dailyGrowthGb, 0);

  const slicedHistory = history.slice(-timeframe);
  const prediction = computePrediction(totalGb, usedGb, dailyRate, warningThresholdPct);

  const firstUsed =
    slicedHistory.length > 0
      ? driveFilter === 'C:'
        ? slicedHistory[0].cUsedGb
        : driveFilter === 'D:'
          ? slicedHistory[0].dUsedGb
          : driveFilter === 'E:'
            ? slicedHistory[0].eUsedGb
            : slicedHistory[0].usedGb
      : usedGb;
  const periodDeltaGb = usedGb - firstUsed;

  return (
    <div className="space-y-6">
      {/* Main Storage Trend & Forecast Chart */}
      <section className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Storage History & Capacity Forecast
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Recorded consumption trends combined with linear 7-day projection
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Drive Selector */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              {(['ALL', 'C:', 'D:', 'E:'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDriveFilter(d)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap font-mono ${
                    driveFilter === d
                      ? 'bg-[#0F294D] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {d === 'ALL' ? 'All Drives' : d}
                </button>
              ))}
            </div>

            {/* Timeframe Selector */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              {([7, 14, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setTimeframe(days)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap font-mono ${
                    timeframe === days
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {days}D
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary Metrics Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-5 mb-5 border-b border-slate-100">
          <div>
            <div className="text-xs text-slate-500">{timeframe}-Day Net Growth</div>
            <div className="mt-1 text-lg font-bold text-slate-900 font-mono tabular-nums">
              +{periodDeltaGb.toFixed(1)} GB
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Current Burn Rate</div>
            <div className="mt-1 text-lg font-bold text-slate-900 font-mono tabular-nums">
              +{dailyRate.toFixed(1)} GB/day
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Remaining Capacity</div>
            <div className="mt-1 text-lg font-bold text-slate-900 font-mono tabular-nums">
              {formatGb(Math.max(0, totalGb - usedGb))}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Estimated Full Date</div>
            <div className="mt-1 text-lg font-bold text-[#0F294D] font-mono tabular-nums">
              {prediction.projectedFullDate}
            </div>
          </div>
        </div>

        <StorageTrendChart
          history={slicedHistory}
          selectedDrive={driveFilter}
          totalCapacityGb={totalGb}
          dailyRateGb={dailyRate}
          height={290}
          showForecast
        />
      </section>

      {/* Bottom 2-Col Analytics: Folder Comparison & Drive Allocation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl bg-white border border-slate-200 p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-900">
              Folder Usage vs. Limit Thresholds
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Dark vertical marker indicates each folder&apos;s custom GB limit
            </p>
          </div>
          <FolderComparisonChart folders={folders} />
        </section>

        <section className="rounded-xl bg-white border border-slate-200 p-6">
          <div className="mb-5">
            <h2 className="text-base font-semibold text-slate-900">
              Drive Allocation Breakdown
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Share of total consumed space and remaining headroom per partition
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {drives.map((drive) => {
              const pct = (drive.usedGb / drive.totalGb) * 100;
              const free = Math.max(0, drive.totalGb - drive.usedGb);
              const drivePred = computePrediction(
                drive.totalGb,
                drive.usedGb,
                drive.dailyGrowthGb,
                warningThresholdPct
              );

              return (
                <div key={drive.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#0F294D]">
                        {drive.letter}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">{drive.name}</span>
                    </div>
                    <span className="text-xs font-mono tabular-nums font-semibold text-slate-700">
                      {pct.toFixed(1)}% used
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden mb-2">
                    <div
                      className={`h-full rounded-full ${
                        pct >= 90 ? 'bg-red-600' : pct >= 80 ? 'bg-amber-500' : 'bg-[#0F294D]'
                      }`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
                    <span>Free: {formatGb(free)}</span>
                    <span>
                      Est. full:{' '}
                      {drivePred.daysUntilFull !== null ? `${drivePred.daysUntilFull} days` : 'Stable'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
