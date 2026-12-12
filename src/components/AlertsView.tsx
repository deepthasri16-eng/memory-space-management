import { useState } from 'react';
import { AlertTriangle, BellPlus, CheckCheck, Trash2 } from 'lucide-react';
import type { StorageAlert } from '../data/sampleStorageData';

interface AlertsViewProps {
  alerts: StorageAlert[];
  warningThresholdPct: number;
  onChangeThreshold: (pct: number) => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDismissAlert: (id: string) => void;
  onTriggerTestAlert: () => void;
}

type AlertFilter = 'all' | 'unread' | 'critical';

export function AlertsView({
  alerts,
  warningThresholdPct,
  onChangeThreshold,
  onMarkRead,
  onMarkAllRead,
  onDismissAlert,
  onTriggerTestAlert,
}: AlertsViewProps) {
  const [filter, setFilter] = useState<AlertFilter>('all');

  const filtered = alerts.filter((a) => {
    if (filter === 'unread') return !a.read;
    if (filter === 'critical') return a.severity === 'critical';
    return true;
  });

  const unreadCount = alerts.filter((a) => !a.read).length;

  return (
    <div className="space-y-6">
      {/* Alert Controls & Low Storage Threshold */}
      <section className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Low-Storage & Growth Notifications
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {alerts.length} total notifications · {unreadCount} unread
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onTriggerTestAlert}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <BellPlus className="h-3.5 w-3.5 text-[#1D4ED8]" />
              <span>Test Low-Storage Alert</span>
            </button>
            <button
              type="button"
              onClick={onMarkAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173B6E] disabled:opacity-45 whitespace-nowrap"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>Mark All Read</span>
            </button>
          </div>
        </div>

        {/* Global Threshold Slider + Filter Tabs */}
        <div className="mt-5 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-6">
          <div className="flex-1 min-w-[240px] max-w-md">
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="warn-threshold" className="font-semibold text-slate-700">
                Low-Storage Warning Threshold
              </label>
              <span className="font-mono tabular-nums font-bold text-[#0F294D]">
                {warningThresholdPct}% capacity
              </span>
            </div>
            <input
              id="warn-threshold"
              type="range"
              min={65}
              max={95}
              step={1}
              value={warningThresholdPct}
              onChange={(e) => onChangeThreshold(Number(e.target.value))}
              className="w-full accent-[#0F294D] cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {(
              [
                { id: 'all', label: 'All Alerts' },
                { id: 'unread', label: 'Unread' },
                { id: 'critical', label: 'Critical' },
              ] as { id: AlertFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-[#0F294D] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Alerts List */}
      <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm text-slate-500">
            No notifications match the selected filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((alert) => (
              <div
                key={alert.id}
                className={`px-6 py-4 flex flex-wrap items-start justify-between gap-4 transition-colors ${
                  alert.read ? 'bg-white' : 'bg-blue-50/35'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <AlertTriangle
                    className={`h-5 w-5 mt-0.5 shrink-0 ${
                      alert.severity === 'critical'
                        ? 'text-red-600'
                        : alert.severity === 'warning'
                          ? 'text-amber-600'
                          : 'text-[#1D4ED8]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {alert.title}
                      </span>
                      {!alert.read && (
                        <span className="text-[11px] font-semibold text-[#1D4ED8]">
                          · New
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{alert.message}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400 font-mono">
                      <span>{alert.target}</span>
                      <span aria-hidden="true">·</span>
                      <span>{alert.timestamp}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          alert.severity === 'critical'
                            ? 'text-red-600 font-semibold'
                            : alert.severity === 'warning'
                              ? 'text-amber-600 font-semibold'
                              : 'text-slate-500'
                        }
                      >
                        {alert.severity}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!alert.read && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(alert.id)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      Mark Read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDismissAlert(alert.id)}
                    aria-label={`Dismiss ${alert.title}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
