export interface DriveInfo {
  id: string;
  letter: string;
  name: string;
  filesystem: string;
  totalGb: number;
  usedGb: number;
  dailyGrowthGb: number;
}

export interface RamInfo {
  totalGb: number;
  usedGb: number;
  cachedGb: number;
}

export interface WatchedFolder {
  id: string;
  label: string;
  path: string;
  driveLetter: string;
  usedGb: number;
  limitGb: number;
  baselineDailyGb: number;
  recent24hGrowthGb: number;
  active: boolean;
}

export interface HistoryPoint {
  dateLabel: string;
  usedGb: number;
  cUsedGb: number;
  dUsedGb: number;
  eUsedGb: number;
}

export type AlertSeverity = 'critical' | 'warning' | 'info';

export interface StorageAlert {
  id: string;
  title: string;
  target: string;
  message: string;
  timestamp: string;
  severity: AlertSeverity;
  read: boolean;
}

export interface PredictionResult {
  dailyRateGb: number;
  daysUntilFull: number | null;
  daysUntilThreshold: number | null;
  projectedFullDate: string;
  status: 'critical' | 'warning' | 'healthy' | 'stable';
}

export const INITIAL_DRIVES: DriveInfo[] = [
  {
    id: 'drive-c',
    letter: 'C:',
    name: 'Local System SSD',
    filesystem: 'NTFS · NVMe',
    totalGb: 512,
    usedGb: 432.6,
    dailyGrowthGb: 2.8,
  },
  {
    id: 'drive-d',
    letter: 'D:',
    name: 'Work & Media Drive',
    filesystem: 'NTFS · NVMe',
    totalGb: 1024,
    usedGb: 678.4,
    dailyGrowthGb: 3.4,
  },
  {
    id: 'drive-e',
    letter: 'E:',
    name: 'Archive & Backups',
    filesystem: 'NTFS · SATA SSD',
    totalGb: 2048,
    usedGb: 1898.5,
    dailyGrowthGb: 5.2,
  },
];

export const INITIAL_RAM: RamInfo = {
  totalGb: 32.0,
  usedGb: 21.8,
  cachedGb: 4.9,
};

export const INITIAL_FOLDERS: WatchedFolder[] = [
  {
    id: 'fld-1',
    label: 'Downloads',
    path: 'C:\\Users\\Alex\\Downloads',
    driveLetter: 'C:',
    usedGb: 46.4,
    limitGb: 40.0,
    baselineDailyGb: 0.9,
    recent24hGrowthGb: 6.4,
    active: true,
  },
  {
    id: 'fld-2',
    label: 'Screen Recordings',
    path: 'D:\\Media\\ScreenCaptures',
    driveLetter: 'D:',
    usedGb: 124.8,
    limitGb: 150.0,
    baselineDailyGb: 1.4,
    recent24hGrowthGb: 14.8,
    active: true,
  },
  {
    id: 'fld-3',
    label: 'System Temp Cache',
    path: 'C:\\Users\\Alex\\AppData\\Local\\Temp',
    driveLetter: 'C:',
    usedGb: 18.6,
    limitGb: 15.0,
    baselineDailyGb: 0.4,
    recent24hGrowthGb: 3.2,
    active: true,
  },
  {
    id: 'fld-4',
    label: 'Projects & Builds',
    path: 'D:\\Projects\\Workspace',
    driveLetter: 'D:',
    usedGb: 88.2,
    limitGb: 120.0,
    baselineDailyGb: 1.2,
    recent24hGrowthGb: 1.5,
    active: true,
  },
  {
    id: 'fld-5',
    label: 'System Snapshots',
    path: 'E:\\Backups\\Snapshots',
    driveLetter: 'E:',
    usedGb: 322.0,
    limitGb: 350.0,
    baselineDailyGb: 2.5,
    recent24hGrowthGb: 2.8,
    active: true,
  },
  {
    id: 'fld-6',
    label: 'Virtual Machines',
    path: 'D:\\VMWare\\Images',
    driveLetter: 'D:',
    usedGb: 142.5,
    limitGb: 200.0,
    baselineDailyGb: 0.6,
    recent24hGrowthGb: 0.5,
    active: true,
  },
];

// Generate realistic 30-day daily storage history leading up to today
export function buildInitialHistory(): HistoryPoint[] {
  const points: HistoryPoint[] = [];
  const baseC = 365;
  const baseD = 592;
  const baseE = 1765;

  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const progress = 29 - i;

    // Slight realistic daily jitter + steady growth
    const spikeDay = progress >= 27 ? (progress - 26) * 4.5 : 0;
    const cUsed = Number((baseC + progress * 2.25 + Math.sin(progress * 0.7) * 1.4).toFixed(1));
    const dUsed = Number((baseD + progress * 2.55 + spikeDay + Math.cos(progress * 0.6) * 2.1).toFixed(1));
    const eUsed = Number((baseE + progress * 4.45 + Math.sin(progress * 0.4) * 1.8).toFixed(1));

    points.push({
      dateLabel: label,
      cUsedGb: cUsed,
      dUsedGb: dUsed,
      eUsedGb: eUsed,
      usedGb: Number((cUsed + dUsed + eUsed).toFixed(1)),
    });
  }

  // Ensure the last point matches current totals exactly
  const last = points[points.length - 1];
  last.cUsedGb = INITIAL_DRIVES[0].usedGb;
  last.dUsedGb = INITIAL_DRIVES[1].usedGb;
  last.eUsedGb = INITIAL_DRIVES[2].usedGb;
  last.usedGb = Number((last.cUsedGb + last.dUsedGb + last.eUsedGb).toFixed(1));

  return points;
}

export const INITIAL_ALERTS: StorageAlert[] = [
  {
    id: 'alt-1',
    title: 'Critical Low Space on Archive Drive (E:)',
    target: 'E:\\',
    message: 'Drive E: is at 92.7% capacity with 149.5 GB remaining. Projected full in 29 days.',
    timestamp: '12 mins ago',
    severity: 'critical',
    read: false,
  },
  {
    id: 'alt-2',
    title: 'Unexpected Growth Spike Detected',
    target: 'D:\\Media\\ScreenCaptures',
    message: 'Folder grew by +14.8 GB in the last 24 hours (10.5x above 1.4 GB/day baseline).',
    timestamp: '38 mins ago',
    severity: 'warning',
    read: false,
  },
  {
    id: 'alt-3',
    title: 'Folder Limit Exceeded: Downloads',
    target: 'C:\\Users\\Alex\\Downloads',
    message: 'Current size (46.4 GB) exceeds your custom limit of 40.0 GB by 6.4 GB.',
    timestamp: '2 hours ago',
    severity: 'warning',
    read: false,
  },
  {
    id: 'alt-4',
    title: 'Folder Limit Exceeded: System Temp Cache',
    target: 'C:\\Users\\Alex\\AppData\\Local\\Temp',
    message: 'Temporary cache reached 18.6 GB against a 15.0 GB ceiling.',
    timestamp: '5 hours ago',
    severity: 'info',
    read: true,
  },
];

export function formatGb(gb: number): string {
  if (gb >= 1000) {
    return `${(gb / 1024).toFixed(2)} TB`;
  }
  return `${gb.toFixed(1)} GB`;
}

export function getFolderStatus(folder: WatchedFolder): 'exceeded' | 'spike' | 'approaching' | 'normal' {
  if (folder.usedGb >= folder.limitGb) return 'exceeded';
  if (folder.recent24hGrowthGb >= Math.max(folder.baselineDailyGb * 3, 4)) return 'spike';
  if (folder.usedGb / folder.limitGb >= 0.85) return 'approaching';
  return 'normal';
}

export function isGrowthSpike(folder: WatchedFolder): boolean {
  return folder.active && folder.recent24hGrowthGb >= Math.max(folder.baselineDailyGb * 3, 4.0);
}

export function computePrediction(
  totalGb: number,
  usedGb: number,
  dailyRateGb: number,
  warningThresholdPct: number,
  extraFreedGb = 0
): PredictionResult {
  const effectiveUsed = Math.max(0, usedGb - extraFreedGb);
  const freeGb = Math.max(0, totalGb - effectiveUsed);
  const thresholdGb = totalGb * (warningThresholdPct / 100);
  const remainingToThreshold = Math.max(0, thresholdGb - effectiveUsed);

  if (dailyRateGb <= 0.05) {
    return {
      dailyRateGb,
      daysUntilFull: null,
      daysUntilThreshold: null,
      projectedFullDate: 'Stable (no growth)',
      status: 'stable',
    };
  }

  const daysUntilFull = Math.max(1, Math.round(freeGb / dailyRateGb));
  const daysUntilThreshold = remainingToThreshold === 0 ? 0 : Math.ceil(remainingToThreshold / dailyRateGb);

  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + daysUntilFull);
  const projectedFullDate = targetDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  let status: PredictionResult['status'] = 'healthy';
  if (daysUntilFull <= 14 || (effectiveUsed / totalGb) * 100 >= 90) {
    status = 'critical';
  } else if (daysUntilFull <= 45 || (effectiveUsed / totalGb) * 100 >= warningThresholdPct) {
    status = 'warning';
  }

  return {
    dailyRateGb,
    daysUntilFull,
    daysUntilThreshold,
    projectedFullDate,
    status,
  };
}
