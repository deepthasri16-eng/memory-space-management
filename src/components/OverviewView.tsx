import { useState } from 'react';
import {
  HardDrive,
  Database,
  Cpu,
  TrendingUp,
  AlertTriangle,
  CalendarClock,
  FolderOpen,
  CheckCircle2,
  ArrowRight,
  Zap,
} from 'lucide-react';
import type {
  DriveInfo,
  RamInfo,
  WatchedFolder,
  HistoryPoint,
  StorageAlert,
} from '../data/sampleStorageData';
import {
  formatGb,
  computePrediction,
  isGrowthSpike,
  getFolderStatus,
} from '../data/sampleStorageData';
import { StorageTrendChart } from './StorageCharts';
import type { NavTab } from './Sidebar';

interface OverviewViewProps {
  drives: DriveInfo[];
  ram: RamInfo;
  folders: WatchedFolder[];
  history: HistoryPoint[];
  alerts: StorageAlert[];
  warningThresholdPct: number;
  onNavigate: (tab: NavTab) => void;
  onSimulateSpike: () => void;
  onMarkAlertRead: (id: string) => void;
  onOpenAddFolder: () => void;
}

export function OverviewView({
  drives,
  ram,
  folders,
  history,
  alerts,
  warningThresholdPct,
  onNavigate,
  onSimulateSpike,
  onMarkAlertRead,
  onOpenAddFolder,
}: OverviewViewProps) {
  const [selectedDriveId, setSelectedDriveId] = useState<string>('ALL');
  const [cleanupSimGb, setCleanupSimGb] = useState<number>(0);

  const totalStorageGb = drives.reduce((s, d) => s + d.totalGb, 0);
  const usedStorageGb = drives.reduce((s, d) => s + d.usedGb, 0);
  const freeStorageGb = Math.max(0, totalStorageGb - usedStorageGb);
  const totalUsedPct = totalStorageGb > 0 ? (usedStorageGb / totalStorageGb) * 100 : 0;
  const totalDailyRate = drives.reduce((s, d) => s + d.dailyGrowthGb, 0);

  const ramPct = ram.totalGb > 0 ? (ram.usedGb / ram.totalGb) * 100 : 0;
  const ramFreeGb = Math.max(0, ram.totalGb - ram.usedGb);

  // Target drive for prediction card
  const selectedDrive = drives.find((d) => d.id === selectedDriveId);
  const predTotal = selectedDrive ? selectedDrive.totalGb : totalStorageGb;
  const predUsed = selectedDrive ? selectedDrive.usedGb : usedStorageGb;
  const predRate = selectedDrive ? selectedDrive.dailyGrowthGb : totalDailyRate;
  const prediction = computePrediction(
    predTotal,
    predUsed,
    predRate,
    warningThresholdPct,
    cleanupSimGb
  );

  const spikeFolders = folders.filter(isGrowthSpike);
  const unreadAlerts = alerts.filter((a) => !a.read);

  const chartDriveFilter: 'ALL' | 'C:' | 'D:' | 'E:' =
    selectedDrive?.letter === 'C:' || selectedDrive?.letter === 'D:' || selectedDrive?.letter === 'E:'
      ? selectedDrive.letter
      : 'ALL';

  return (
    <div className="space-y-6">
      {/* Row 1: Top 4 KPI Storage & RAM Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Total Space */}
        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Storage</span>
            <HardDrive className="h-4 w-4 text-[#0F294D]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {formatGb(totalStorageGb)}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {drives.length} active partitions · Healthy pool
          </p>
        </div>

        {/* Used Space */}
        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Used Space</span>
            <Database className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {formatGb(usedStorageGb)}
          </div>
          <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            {totalUsedPct.toFixed(1)}% allocated · +{totalDailyRate.toFixed(1)} GB/day
          </p>
        </div>

        {/* Free Space */}
        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Free Space</span>
            <CheckCircle2
              className={`h-4 w-4 ${
                totalUsedPct >= warningThresholdPct ? 'text-amber-600' : 'text-emerald-600'
              }`}
            />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {formatGb(freeStorageGb)}
          </div>
          <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            {(100 - totalUsedPct).toFixed(1)}% available across drives
          </p>
        </div>

        {/* RAM Usage Percentage */}
        <div className="rounded-xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>RAM Usage</span>
            <Cpu className="h-4 w-4 text-[#1D4ED8]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {ramPct.toFixed(1)}%
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {ram.usedGb.toFixed(1)} / {ram.totalGb.toFixed(0)} GB
            </span>
          </div>
          <div className="mt-2.5 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                ramPct >= 85 ? 'bg-red-600' : ramPct >= 70 ? 'bg-amber-500' : 'bg-[#1D4ED8]'
              }`}
              style={{ width: `${Math.min(100, ramPct)}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            {ramFreeGb.toFixed(1)} GB free · {ram.cachedGb.toFixed(1)} GB cached
          </p>
        </div>
      </div>

      {/* Row 2: Drive Storage Usage Progress Bars */}
      <section className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Drive Capacity & Usage Progress
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a drive to focus the prediction engine and history chart below
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setSelectedDriveId('ALL')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                selectedDriveId === 'ALL'
                  ? 'bg-[#0F294D] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Drives
            </button>
            {drives.map((drive) => (
              <button
                key={drive.id}
                type="button"
                onClick={() => setSelectedDriveId(drive.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap font-mono ${
                  selectedDriveId === drive.id
                    ? 'bg-[#0F294D] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {drive.letter}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {drives.map((drive) => {
            const pct = (drive.usedGb / drive.totalGb) * 100;
            const freeGb = Math.max(0, drive.totalGb - drive.usedGb);
            const isCritical = pct >= 90;
            const isWarning = pct >= warningThresholdPct && pct < 90;
            const statusText = isCritical
              ? 'Critical Low'
              : isWarning
                ? 'Approaching Limit'
                : 'Healthy';

            return (
              <div
                key={drive.id}
                className={`py-4 first:pt-0 last:pb-0 transition-colors ${
                  selectedDriveId === drive.id ? 'bg-blue-50/40 -mx-3 px-3 rounded-lg' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="font-mono text-sm font-bold text-[#0F294D]">
                      {drive.letter}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">{drive.name}</span>
                    <span className="text-xs text-slate-400 hidden sm:inline">
                      {drive.filesystem}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                    <span
                      className={`font-semibold ${
                        isCritical
                          ? 'text-red-600'
                          : isWarning
                            ? 'text-amber-600'
                            : 'text-emerald-700'
                      }`}
                    >
                      {statusText}
                    </span>
                    <span className="text-slate-700">
                      {formatGb(drive.usedGb)} / {formatGb(drive.totalGb)}
                    </span>
                    <span className="font-bold text-slate-900 w-12 text-right">
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isCritical ? 'bg-red-600' : isWarning ? 'bg-amber-500' : 'bg-[#1D4ED8]'
                    }`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>

                <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
                  <span>{formatGb(freeGb)} free remaining</span>
                  <span>+{drive.dailyGrowthGb.toFixed(1)} GB/day average growth</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Row 3: Storage-Full Prediction & Unexpected Growth Detection */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Storage-Full Prediction */}
        <section className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <CalendarClock className="h-5 w-5 text-[#1D4ED8]" />
                <h2 className="text-base font-semibold text-slate-900">
                  Storage-Full Prediction
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-500">
                Target: {selectedDrive ? selectedDrive.letter : 'All Drives'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-100">
              <div>
                <div className="text-xs text-slate-500">Time Until Full</div>
                <div
                  className={`mt-1 text-2xl font-bold font-mono tabular-nums ${
                    prediction.status === 'critical'
                      ? 'text-red-600'
                      : prediction.status === 'warning'
                        ? 'text-amber-600'
                        : 'text-[#0F294D]'
                  }`}
                >
                  {prediction.daysUntilFull !== null ? `${prediction.daysUntilFull}d` : '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Projected Date</div>
                <div className="mt-1 text-sm font-semibold text-slate-900 font-mono tabular-nums pt-1.5">
                  {prediction.projectedFullDate}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Daily Burn Rate</div>
                <div className="mt-1 text-sm font-semibold text-slate-900 font-mono tabular-nums pt-1.5">
                  +{prediction.dailyRateGb.toFixed(1)} GB/day
                </div>
              </div>
            </div>

            {/* Interactive Cleanup Runway Simulator */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs mb-2">
                <label htmlFor="cleanup-sim" className="font-medium text-slate-700">
                  Simulate freeing space
                </label>
                <span className="font-mono tabular-nums font-semibold text-[#1D4ED8]">
                  +{cleanupSimGb} GB freed
                </span>
              </div>
              <input
                id="cleanup-sim"
                type="range"
                min={0}
                max={200}
                step={10}
                value={cleanupSimGb}
                onChange={(e) => setCleanupSimGb(Number(e.target.value))}
                className="w-full accent-[#0F294D] cursor-pointer"
              />
              <div className="mt-1 flex items-center justify-between text-xs text-slate-400 font-mono">
                <span>0 GB</span>
                <span>100 GB</span>
                <span>200 GB</span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              {prediction.daysUntilThreshold === 0
                ? `Already above ${warningThresholdPct}% alert threshold`
                : `${prediction.daysUntilThreshold ?? '—'} days until ${warningThresholdPct}% threshold`}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:text-[#0F294D] whitespace-nowrap"
            >
              <span>View Forecast</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        {/* Unexpected Growth Detection */}
        <section className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2.5">
                <TrendingUp className="h-5 w-5 text-amber-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  Unexpected Growth Detection
                </h2>
              </div>
              <button
                type="button"
                onClick={onSimulateSpike}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                <Zap className="h-3.5 w-3.5 text-amber-600" />
                <span>Simulate Spike</span>
              </button>
            </div>

            {spikeFolders.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500">
                No unexpected storage spikes detected in the past 24 hours.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {spikeFolders.slice(0, 3).map((folder) => {
                  const multiplier = (folder.recent24hGrowthGb / Math.max(0.1, folder.baselineDailyGb)).toFixed(1);
                  return (
                    <div key={folder.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {folder.label}
                          </div>
                          <div className="text-xs font-mono text-slate-400 truncate">
                            {folder.path}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-bold font-mono tabular-nums text-amber-700">
                            +{folder.recent24hGrowthGb.toFixed(1)} GB / 24h
                          </div>
                          <div className="text-xs text-slate-500 font-mono tabular-nums">
                            {multiplier}x baseline ({folder.baselineDailyGb.toFixed(1)} GB)
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              {spikeFolders.length} folder{spikeFolders.length === 1 ? '' : 's'} exceeding 3x daily baseline
            </span>
            <button
              type="button"
              onClick={() => onNavigate('folders')}
              className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:text-[#0F294D] whitespace-nowrap"
            >
              <span>Manage Folders</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      </div>

      {/* Row 4: Trend Chart + Watched Folders & Low-Storage Notifications */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Chart Preview (2 cols) */}
        <section className="xl:col-span-2 rounded-xl bg-white border border-slate-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                14-Day Storage Growth & Forecast
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Showing {selectedDrive ? `${selectedDrive.letter} (${selectedDrive.name})` : 'Combined Pool'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-semibold text-[#1D4ED8] hover:text-[#0F294D] whitespace-nowrap"
            >
              Full Analytics
            </button>
          </div>
          <StorageTrendChart
            history={history.slice(-14)}
            selectedDrive={chartDriveFilter}
            totalCapacityGb={predTotal}
            dailyRateGb={predRate}
            height={230}
            showForecast
          />
        </section>

        {/* Notifications & Quick Folder Watch (1 col) */}
        <section className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900">
                Low-Storage Alerts
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {unreadAlerts.length} unread
              </span>
            </div>

            {alerts.length === 0 ? (
              <p className="py-6 text-sm text-slate-500 text-center">
                No active storage notifications.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {alerts.slice(0, 3).map((alert) => (
                  <div key={alert.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <AlertTriangle
                          className={`h-4 w-4 mt-0.5 shrink-0 ${
                            alert.severity === 'critical'
                              ? 'text-red-600'
                              : alert.severity === 'warning'
                                ? 'text-amber-600'
                                : 'text-blue-600'
                          }`}
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-semibold ${
                              alert.read ? 'text-slate-500' : 'text-slate-900'
                            }`}
                          >
                            {alert.title}
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                            {alert.message}
                          </p>
                          <div className="mt-1 text-[11px] text-slate-400">
                            {alert.timestamp} · {alert.severity}
                          </div>
                        </div>
                      </div>
                      {!alert.read && (
                        <button
                          type="button"
                          onClick={() => onMarkAlertRead(alert.id)}
                          className="text-[11px] font-semibold text-[#1D4ED8] hover:underline shrink-0 whitespace-nowrap"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onOpenAddFolder}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 whitespace-nowrap"
            >
              <FolderOpen className="h-3.5 w-3.5 text-[#1D4ED8]" />
              <span>Watch New Folder</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              className="text-xs font-semibold text-[#1D4ED8] hover:text-[#0F294D] whitespace-nowrap"
            >
              All Alerts
            </button>
          </div>
        </section>
      </div>

      {/* Row 5: Top Folder Limits Snapshot */}
      <section className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Folder Limits Snapshot
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Watched directories compared against custom GB ceilings
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('folders')}
            className="text-xs font-semibold text-[#1D4ED8] hover:text-[#0F294D] whitespace-nowrap"
          >
            Edit Limits
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
          {folders.slice(0, 6).map((folder) => {
            const pct = (folder.usedGb / folder.limitGb) * 100;
            const status = getFolderStatus(folder);
            return (
              <div key={folder.id} className="pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                  <span className="font-semibold text-slate-900 truncate">{folder.label}</span>
                  <span
                    className={`font-mono font-semibold tabular-nums shrink-0 ${
                      status === 'exceeded'
                        ? 'text-red-600'
                        : status === 'spike' || status === 'approaching'
                          ? 'text-amber-600'
                          : 'text-slate-600'
                    }`}
                  >
                    {folder.usedGb.toFixed(1)} / {folder.limitGb.toFixed(0)} GB
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      status === 'exceeded'
                        ? 'bg-red-600'
                        : status === 'spike' || status === 'approaching'
                          ? 'bg-amber-500'
                          : 'bg-[#1D4ED8]'
                    }`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span className="truncate max-w-[170px]">{folder.path}</span>
                  <span>+{folder.recent24hGrowthGb.toFixed(1)} GB/24h</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
