import { useState, useMemo } from 'react';
import { Menu, RefreshCw, Plus, CheckCircle2 } from 'lucide-react';
import {
  INITIAL_DRIVES,
  INITIAL_RAM,
  INITIAL_FOLDERS,
  INITIAL_ALERTS,
  buildInitialHistory,
  type DriveInfo,
  type RamInfo,
  type WatchedFolder,
  type StorageAlert,
  type HistoryPoint,
} from './data/sampleStorageData';
import { Sidebar, type NavTab } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { FoldersView } from './components/FoldersView';
import { AnalyticsView } from './components/AnalyticsView';
import { AlertsView } from './components/AlertsView';
import { AddFolderModal } from './components/AddFolderModal';

const TAB_TITLES: Record<NavTab, string> = {
  overview: 'Overview',
  folders: 'Folder Limits',
  analytics: 'Storage Analytics',
  alerts: 'Notifications',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [drives, setDrives] = useState<DriveInfo[]>(INITIAL_DRIVES);
  const [ram, setRam] = useState<RamInfo>(INITIAL_RAM);
  const [folders, setFolders] = useState<WatchedFolder[]>(INITIAL_FOLDERS);
  const [history, setHistory] = useState<HistoryPoint[]>(() => buildInitialHistory());
  const [alerts, setAlerts] = useState<StorageAlert[]>(INITIAL_ALERTS);
  const [warningThresholdPct, setWarningThresholdPct] = useState<number>(85);

  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<WatchedFolder | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const unreadAlerts = useMemo(
    () => alerts.filter((a) => !a.read).length,
    [alerts]
  );

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleRefreshScan = () => {
    // Simulate a realistic live telemetry poll on RAM and drives
    const ramDelta = Number(((Math.random() - 0.45) * 1.6).toFixed(1));
    setRam((prev) => ({
      ...prev,
      usedGb: Number(Math.min(prev.totalGb - 2, Math.max(8, prev.usedGb + ramDelta)).toFixed(1)),
    }));

    setDrives((prevDrives) => {
      const updated = prevDrives.map((d) => {
        const delta = Number((Math.random() * 0.4).toFixed(1));
        const nextUsed = Math.min(d.totalGb, Number((d.usedGb + delta).toFixed(1)));
        return { ...d, usedGb: nextUsed };
      });

      setHistory((prevHist) => {
        if (prevHist.length === 0) return prevHist;
        const copy = [...prevHist];
        const last = { ...copy[copy.length - 1] };
        last.cUsedGb = updated[0].usedGb;
        last.dUsedGb = updated[1].usedGb;
        last.eUsedGb = updated[2].usedGb;
        last.usedGb = Number((last.cUsedGb + last.dUsedGb + last.eUsedGb).toFixed(1));
        copy[copy.length - 1] = last;
        return copy;
      });

      return updated;
    });

    showToast('Storage & RAM scan completed');
  };

  const handleSimulateSpike = () => {
    const target = folders.find((f) => f.id === 'fld-4') ?? folders[0];
    if (!target) return;

    const spikeGb = 12.4;
    setFolders((prev) =>
      prev.map((f) =>
        f.id === target.id
          ? {
              ...f,
              usedGb: Number((f.usedGb + spikeGb).toFixed(1)),
              recent24hGrowthGb: Number((f.recent24hGrowthGb + spikeGb).toFixed(1)),
            }
          : f
      )
    );

    setDrives((prev) =>
      prev.map((d) =>
        d.letter === target.driveLetter
          ? {
              ...d,
              usedGb: Math.min(d.totalGb, Number((d.usedGb + spikeGb).toFixed(1))),
              dailyGrowthGb: Number((d.dailyGrowthGb + 2.1).toFixed(1)),
            }
          : d
      )
    );

    const newAlert: StorageAlert = {
      id: `alt-${Date.now()}`,
      title: `Unexpected Growth Spike: ${target.label}`,
      target: target.path,
      message: `Sudden +${spikeGb.toFixed(1)} GB growth detected in ${target.label} (${target.driveLetter}).`,
      timestamp: 'Just now',
      severity: 'warning',
      read: false,
    };
    setAlerts((prev) => [newAlert, ...prev]);
    showToast(`Growth spike detected in ${target.label} (+${spikeGb} GB)`);
  };

  const handleSaveFolder = (payload: {
    id?: string;
    label: string;
    path: string;
    driveLetter: string;
    usedGb: number;
    limitGb: number;
  }) => {
    if (payload.id) {
      setFolders((prev) =>
        prev.map((f) =>
          f.id === payload.id
            ? {
                ...f,
                label: payload.label,
                path: payload.path,
                driveLetter: payload.driveLetter,
                limitGb: payload.limitGb,
              }
            : f
        )
      );
      showToast(`Updated limit for ${payload.label} to ${payload.limitGb} GB`);
    } else {
      const newFolder: WatchedFolder = {
        id: `fld-${Date.now()}`,
        label: payload.label,
        path: payload.path,
        driveLetter: payload.driveLetter,
        usedGb: payload.usedGb,
        limitGb: payload.limitGb,
        baselineDailyGb: 0.8,
        recent24hGrowthGb: 0.6,
        active: true,
      };
      setFolders((prev) => [newFolder, ...prev]);

      if (payload.usedGb >= payload.limitGb) {
        setAlerts((prev) => [
          {
            id: `alt-${Date.now()}`,
            title: `Folder Limit Exceeded: ${payload.label}`,
            target: payload.path,
            message: `Current size (${payload.usedGb.toFixed(1)} GB) exceeds custom limit of ${payload.limitGb.toFixed(0)} GB.`,
            timestamp: 'Just now',
            severity: 'warning',
            read: false,
          },
          ...prev,
        ]);
      }
      showToast(`Added ${payload.label} to monitored folders`);
    }
    setEditingFolder(null);
  };

  const handleToggleFolder = (id: string) => {
    setFolders((prev) =>
      prev.map((f) => (f.id === id ? { ...f, active: !f.active } : f))
    );
  };

  const handleRemoveFolder = (id: string) => {
    const target = folders.find((f) => f.id === id);
    setFolders((prev) => prev.filter((f) => f.id !== id));
    if (target) showToast(`Removed ${target.label} from monitoring`);
  };

  const handleMarkAlertRead = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, read: true } : a)));
  };

  const handleMarkAllRead = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
    showToast('All notifications marked as read');
  };

  const handleDismissAlert = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const handleTriggerTestAlert = () => {
    const cDrive = drives[0];
    const pct = cDrive ? ((cDrive.usedGb / cDrive.totalGb) * 100).toFixed(1) : '85.0';
    setAlerts((prev) => [
      {
        id: `alt-${Date.now()}`,
        title: `Low Storage Warning on System Drive (${cDrive?.letter ?? 'C:'})`,
        target: `${cDrive?.letter ?? 'C:'}\\`,
        message: `Drive usage is ${pct}%, exceeding your ${warningThresholdPct}% alert threshold.`,
        timestamp: 'Just now',
        severity: 'critical',
        read: false,
      },
      ...prev,
    ]);
    showToast('Low-storage notification triggered');
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadAlerts={unreadAlerts}
        drives={drives}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm whitespace-nowrap truncate">
              <span className="font-semibold text-slate-400">SpaceGuard</span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="font-bold text-slate-900">{TAB_TITLES[activeTab]}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleRefreshScan}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#0F294D]" />
              <span>Run Scan</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingFolder(null);
                setFolderModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F294D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173B6E] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Folder</span>
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewView
              drives={drives}
              ram={ram}
              folders={folders}
              history={history}
              alerts={alerts}
              warningThresholdPct={warningThresholdPct}
              onNavigate={setActiveTab}
              onSimulateSpike={handleSimulateSpike}
              onMarkAlertRead={handleMarkAlertRead}
              onOpenAddFolder={() => {
                setEditingFolder(null);
                setFolderModalOpen(true);
              }}
            />
          )}

          {activeTab === 'folders' && (
            <FoldersView
              folders={folders}
              onOpenAdd={() => {
                setEditingFolder(null);
                setFolderModalOpen(true);
              }}
              onEditFolder={(folder) => {
                setEditingFolder(folder);
                setFolderModalOpen(true);
              }}
              onToggleActive={handleToggleFolder}
              onRemoveFolder={handleRemoveFolder}
            />
          )}

          {activeTab === 'analytics' && (
            <AnalyticsView
              drives={drives}
              folders={folders}
              history={history}
              warningThresholdPct={warningThresholdPct}
            />
          )}

          {activeTab === 'alerts' && (
            <AlertsView
              alerts={alerts}
              warningThresholdPct={warningThresholdPct}
              onChangeThreshold={setWarningThresholdPct}
              onMarkRead={handleMarkAlertRead}
              onMarkAllRead={handleMarkAllRead}
              onDismissAlert={handleDismissAlert}
              onTriggerTestAlert={handleTriggerTestAlert}
            />
          )}
        </main>
      </div>

      {/* Add / Edit Folder Limit Modal */}
      <AddFolderModal
        open={folderModalOpen}
        editingFolder={editingFolder}
        onClose={() => {
          setFolderModalOpen(false);
          setEditingFolder(null);
        }}
        onSave={handleSaveFolder}
      />

      {/* Action Confirmation Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-lg bg-[#0B192C] px-4 py-3 text-xs font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-blue-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
