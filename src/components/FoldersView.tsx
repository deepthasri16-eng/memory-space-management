import { useState } from 'react';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  FolderOpen,
} from 'lucide-react';
import type { WatchedFolder } from '../data/sampleStorageData';
import { getFolderStatus } from '../data/sampleStorageData';

interface FoldersViewProps {
  folders: WatchedFolder[];
  onOpenAdd: () => void;
  onEditFolder: (folder: WatchedFolder) => void;
  onToggleActive: (id: string) => void;
  onRemoveFolder: (id: string) => void;
}

type StatusFilter = 'all' | 'exceeded' | 'spike' | 'approaching' | 'normal';

export function FoldersView({
  folders,
  onOpenAdd,
  onEditFolder,
  onToggleActive,
  onRemoveFolder,
}: FoldersViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');

  const filtered = folders.filter((f) => {
    const matchesQuery =
      f.label.toLowerCase().includes(query.toLowerCase()) ||
      f.path.toLowerCase().includes(query.toLowerCase());
    if (!matchesQuery) return false;
    if (filter === 'all') return true;
    return getFolderStatus(f) === filter;
  });

  const exceededCount = folders.filter((f) => getFolderStatus(f) === 'exceeded').length;
  const spikeCount = folders.filter((f) => getFolderStatus(f) === 'spike').length;

  return (
    <div className="space-y-6">
      {/* Summary Header & Controls */}
      <div className="rounded-xl bg-white border border-slate-200 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Monitored Folders & Custom Limits
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {folders.length} watched directories · {exceededCount} over limit · {spikeCount} growth spike detected
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAdd}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0F294D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173B6E] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Add Folder</span>
          </button>
        </div>

        {/* Search & Filter Row */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search folder name or path..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'exceeded', label: 'Over Limit' },
                { id: 'spike', label: 'Growth Spike' },
                { id: 'approaching', label: 'Approaching' },
                { id: 'normal', label: 'Normal' },
              ] as { id: StatusFilter; label: string }[]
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
      </div>

      {/* Folders Data Table */}
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <FolderOpen className="mx-auto h-8 w-8 text-slate-300" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No matching monitored folders
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Adjust your search filter or add a new folder to start tracking its custom GB limit.
            </p>
            <button
              type="button"
              onClick={onOpenAdd}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0F294D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173B6E]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add First Folder</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-5">Folder</th>
                  <th className="py-3 px-4">Usage vs. Custom Limit</th>
                  <th className="py-3 px-4 text-right">24h Growth</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-center">Monitor</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((folder) => {
                  const pct = (folder.usedGb / folder.limitGb) * 100;
                  const status = getFolderStatus(folder);

                  const statusLabel =
                    status === 'exceeded'
                      ? 'Over Limit'
                      : status === 'spike'
                        ? 'Spike Detected'
                        : status === 'approaching'
                          ? 'Approaching'
                          : 'Nominal';

                  const statusColor =
                    status === 'exceeded'
                      ? 'text-red-600'
                      : status === 'spike' || status === 'approaching'
                        ? 'text-amber-600'
                        : 'text-emerald-700';

                  return (
                    <tr key={folder.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-slate-900">{folder.label}</div>
                        <div className="text-xs font-mono text-slate-400 truncate max-w-[260px]">
                          {folder.path}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 min-w-[210px]">
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
                          <span className="font-semibold text-slate-900">
                            {folder.usedGb.toFixed(1)} GB
                          </span>
                          <span className="text-slate-500">
                            Limit {folder.limitGb.toFixed(0)} GB ({pct.toFixed(0)}%)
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
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        <div
                          className={`text-xs font-semibold ${
                            status === 'spike' ? 'text-amber-700' : 'text-slate-700'
                          }`}
                        >
                          +{folder.recent24hGrowthGb.toFixed(1)} GB
                        </div>
                        <div className="text-[11px] text-slate-400">
                          base {folder.baselineDailyGb.toFixed(1)} GB
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`text-xs font-semibold whitespace-nowrap ${statusColor}`}>
                          {statusLabel}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => onToggleActive(folder.id)}
                          className={`rounded-md px-2.5 py-1 text-xs font-medium border transition-colors whitespace-nowrap ${
                            folder.active
                              ? 'border-blue-200 bg-blue-50 text-[#0F294D]'
                              : 'border-slate-200 bg-slate-100 text-slate-500'
                          }`}
                        >
                          {folder.active ? 'Active' : 'Paused'}
                        </button>
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditFolder(folder)}
                            aria-label={`Edit limit for ${folder.label}`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#0F294D]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveFolder(folder.id)}
                            aria-label={`Remove ${folder.label}`}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
