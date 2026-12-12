import { useState, useEffect, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { WatchedFolder } from '../data/sampleStorageData';

interface AddFolderModalProps {
  open: boolean;
  editingFolder: WatchedFolder | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    label: string;
    path: string;
    driveLetter: string;
    usedGb: number;
    limitGb: number;
  }) => void;
}

export function AddFolderModal({
  open,
  editingFolder,
  onClose,
  onSave,
}: AddFolderModalProps) {
  const [label, setLabel] = useState('');
  const [path, setPath] = useState('');
  const [driveLetter, setDriveLetter] = useState('C:');
  const [usedGb, setUsedGb] = useState('12.5');
  const [limitGb, setLimitGb] = useState('50');
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingFolder) {
      setLabel(editingFolder.label);
      setPath(editingFolder.path);
      setDriveLetter(editingFolder.driveLetter);
      setUsedGb(String(editingFolder.usedGb));
      setLimitGb(String(editingFolder.limitGb));
      setError('');
    } else {
      setLabel('');
      setPath('C:\\Users\\Alex\\Documents');
      setDriveLetter('C:');
      setUsedGb('14.0');
      setLimitGb('40');
      setError('');
    }
  }, [editingFolder, open]);

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedUsed = parseFloat(usedGb);
    const parsedLimit = parseFloat(limitGb);

    if (!label.trim() || !path.trim()) {
      setError('Please enter both a folder name and path.');
      return;
    }
    if (Number.isNaN(parsedLimit) || parsedLimit <= 0) {
      setError('Custom limit must be greater than 0 GB.');
      return;
    }
    if (Number.isNaN(parsedUsed) || parsedUsed < 0) {
      setError('Current size must be 0 GB or greater.');
      return;
    }

    onSave({
      id: editingFolder?.id,
      label: label.trim(),
      path: path.trim(),
      driveLetter,
      usedGb: Number(parsedUsed.toFixed(1)),
      limitGb: Number(parsedLimit.toFixed(1)),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="folder-modal-title"
    >
      <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 id="folder-modal-title" className="text-base font-semibold text-slate-900">
            {editingFolder ? 'Edit Folder Limit' : 'Add Monitored Folder'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <div>
            <label htmlFor="folder-label" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Folder Label
            </label>
            <input
              id="folder-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Video Exports"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <label htmlFor="folder-drive" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Drive
              </label>
              <select
                id="folder-drive"
                value={driveLetter}
                onChange={(e) => setDriveLetter(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              >
                <option value="C:">C:</option>
                <option value="D:">D:</option>
                <option value="E:">E:</option>
              </select>
            </div>
            <div className="col-span-2">
              <label htmlFor="folder-path" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Folder Path
              </label>
              <input
                id="folder-path"
                type="text"
                value={path}
                onChange={(e) => setPath(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="folder-used" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Current Size (GB)
              </label>
              <input
                id="folder-used"
                type="number"
                step="0.1"
                min="0"
                value={usedGb}
                onChange={(e) => setUsedGb(e.target.value)}
                disabled={Boolean(editingFolder)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 disabled:bg-slate-50 disabled:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
            <div>
              <label htmlFor="folder-limit" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Custom Limit (GB)
              </label>
              <input
                id="folder-limit"
                type="number"
                step="1"
                min="1"
                value={limitGb}
                onChange={(e) => setLimitGb(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0F294D] px-4 py-2 text-sm font-semibold text-white hover:bg-[#173B6E] whitespace-nowrap"
            >
              {editingFolder ? 'Save Limit' : 'Add Folder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
