import React, { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from './Button';

export interface ExportMenuOption<F extends string> {
  format: F;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

/**
 * Generic "Export ▾" dropdown button — a download-triggers-a-blob format
 * picker. Factored out of Invoices.tsx's inline implementation so FR-11.3
 * (insurance claim export) and FR-12.6 (accounting report export) reuse the
 * same menu/outside-click/loading-state plumbing instead of re-hand-rolling it.
 */
export function ExportMenu<F extends string>({
  formats,
  onExport,
  label = 'Export',
}: {
  formats: ExportMenuOption<F>[];
  onExport: (format: F) => Promise<void> | void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState<F | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const handleClick = async (format: F) => {
    setOpen(false);
    setExporting(format);
    try {
      await onExport(format);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="relative" ref={ref}>
      <Button variant="secondary" icon={Download} onClick={() => setOpen((v) => !v)} loading={!!exporting}>
        {label}
      </Button>
      {open && (
        <div className="absolute right-0 mt-1 w-40 bg-white border border-slate-200 rounded-xl shadow-lg z-10 overflow-hidden">
          {formats.map(({ format, label: optLabel, icon: Icon }) => (
            <button
              key={format}
              onClick={() => handleClick(format)}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <Icon className="h-3.5 w-3.5" /> {optLabel}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Shared download-a-blob helper so every export button triggers the save the same way. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.URL.revokeObjectURL(url);
}

/** Opens a blob (e.g. a generated PDF) in a new tab for viewing/printing,
 *  instead of forcing a download — used for dispatch notes/challans (FR-3.4)
 *  where the point is to look at it or hit print, not save it to disk. */
export function openBlobInNewTab(blob: Blob) {
  const url = window.URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener,noreferrer');
  // Revoke on a delay — revoking immediately can race the new tab's load.
  setTimeout(() => window.URL.revokeObjectURL(url), 30000);
}

export default ExportMenu;
