import {
  LayoutDashboard,
  FolderKanban,
  BarChart3,
  Bell,
  ShieldCheck,
  HardDrive,
  X,
} from 'lucide-react';
import type { DriveInfo } from '../data/sampleStorageData';
import { formatGb } from '../data/sampleStorageData';

export type NavTab = 'overview' | 'folders' | 'analytics' | 'alerts';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  unreadAlerts: number;
  drives: DriveInfo[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'folders', label: 'Folder Limits', icon: FolderKanban },
  { id: 'analytics', label: 'Storage Analytics', icon: BarChart3 },
  { id: 'alerts', label: 'Notifications', icon: Bell },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  unreadAlerts,
  drives,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const totalGb = drives.reduce((sum, d) => sum + d.totalGb, 0);
  const usedGb = drives.reduce((sum, d) => sum + d.usedGb, 0);
  const totalPct = totalGb > 0 ? (usedGb / totalGb) * 100 : 0;

  const content = (
    <div className="flex h-full flex-col bg-[#0B192C] text-slate-100 select-none">
      {/* Brand Lockup */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1D4ED8] text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap truncate">
            SpaceGuard
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 px-3 py-5 space-y-1.5" aria-label="Main Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                isActive
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.id === 'alerts' && unreadAlerts > 0 && (
                <span className="font-mono text-xs font-semibold tabular-nums text-amber-300">
                  {unreadAlerts}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Total Capacity Summary */}
      <div className="px-4 py-4 border-t border-white/10">
        <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
          <span className="flex items-center gap-2 font-medium">
            <HardDrive className="h-3.5 w-3.5 text-blue-400" />
            <span>Total Pool</span>
          </span>
          <span className="font-mono tabular-nums text-white">
            {totalPct.toFixed(1)}%
          </span>
        </div>
        <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              totalPct >= 90
                ? 'bg-red-500'
                : totalPct >= 80
                  ? 'bg-amber-400'
                  : 'bg-blue-400'
            }`}
            style={{ width: `${Math.min(100, totalPct)}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums">
          <span>{formatGb(usedGb)} used</span>
          <span>{formatGb(totalGb)}</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#0B192C]">
        <div className="sticky top-0 h-screen">{content}</div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full shadow-xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
