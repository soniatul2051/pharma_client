import React, { useRef, useState } from 'react';
import {
  Upload,
  FileText,
  RotateCw,
  ArrowUp,
  ArrowDown,
  Trash2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/shared/ui/Button';

export interface StagedBillPage {
  id: string;
  file: File;
  previewUrl: string | null;
  isPdf: boolean;
  rotationDegrees: number;
}

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_FILES = 10;

interface Props {
  pages: StagedBillPage[];
  onChange: React.Dispatch<React.SetStateAction<StagedBillPage[]>>;
  disabled?: boolean;
}

export const BillUploadDropzone: React.FC<Props> = ({ pages, onChange, disabled }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const addFiles = (incoming: FileList | File[]) => {
    const errs: string[] = [];
    const list = Array.from(incoming);
    if (pages.length + list.length > MAX_FILES) {
      errs.push(`Maximum ${MAX_FILES} files allowed per import.`);
    }

    const accepted: StagedBillPage[] = [];
    for (const file of list.slice(0, Math.max(0, MAX_FILES - pages.length))) {
      if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
        errs.push(`"${file.name}" has unsupported format (${file.type || 'unknown'}). Allowed: JPG, JPEG, PNG, WEBP, PDF.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        errs.push(`"${file.name}" exceeds the 15 MB file limit.`);
        continue;
      }
      const isPdf = file.type.toLowerCase() === 'application/pdf';
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl: isPdf ? null : URL.createObjectURL(file),
        isPdf,
        rotationDegrees: 0,
      });
    }

    setValidationErrors(errs);
    if (accepted.length > 0) {
      onChange((prev) => [...prev, ...accepted]);
    }
  };

  const rotatePage = (id: string) => {
    onChange((prev) =>
      prev.map((p) => (p.id === id ? { ...p, rotationDegrees: (p.rotationDegrees + 90) % 360 } : p)),
    );
  };

  const movePage = (idx: number, dir: -1 | 1) => {
    onChange((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const removePage = (id: string) => {
    onChange((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleReplace = (file: File) => {
    if (!replacingId) return;
    if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
      setValidationErrors([`Unsupported file format for "${file.name}".`]);
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setValidationErrors([`"${file.name}" exceeds the 15 MB limit.`]);
      return;
    }
    setValidationErrors([]);
    const isPdf = file.type.toLowerCase() === 'application/pdf';
    onChange((prev) =>
      prev.map((p) => {
        if (p.id !== replacingId) return p;
        if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
        return {
          ...p,
          file,
          isPdf,
          previewUrl: isPdf ? null : URL.createObjectURL(file),
          rotationDegrees: 0,
        };
      }),
    );
    setReplacingId(null);
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (!disabled && e.dataTransfer.files.length > 0) {
            addFiles(e.dataTransfer.files);
          }
        }}
        onClick={() => !disabled && fileInputRef.current?.click()}
        className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${
          dragActive
            ? 'border-indigo-500 bg-indigo-50/50'
            : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/20'
        } ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <input
          ref={replaceInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleReplace(f);
            e.target.value = '';
          }}
        />
        <div className="mx-auto mb-3 h-12 w-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
          <Upload className="h-6 w-6" />
        </div>
        <div className="text-sm font-semibold text-slate-800">
          Drag & drop supplier bill images or PDFs here, or click to browse
        </div>
        <div className="mt-1 text-xs text-slate-500">
          Supports JPG, JPEG, PNG, WEBP, single-page & multi-page PDFs (up to {MAX_FILES} files, 15 MB each)
        </div>
      </div>

      {validationErrors.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 space-y-1">
          {validationErrors.map((err, i) => (
            <div key={i} className="flex items-center gap-2 text-xs text-rose-700 font-medium">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{err}</span>
            </div>
          ))}
        </div>
      )}

      {pages.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {pages.map((p, idx) => (
            <div
              key={p.id}
              className="rounded-xl border border-slate-200 bg-white p-3 flex flex-col gap-2.5 shadow-sm"
            >
              <div className="relative h-40 rounded-lg bg-slate-100 overflow-hidden flex items-center justify-center">
                {p.isPdf ? (
                  <div className="flex flex-col items-center gap-1.5 text-slate-600">
                    <FileText className="h-10 w-10 text-rose-500" />
                    <span className="text-xs font-semibold">PDF Document</span>
                  </div>
                ) : (
                  <img
                    src={p.previewUrl ?? ''}
                    alt={p.file.name}
                    className="max-h-full max-w-full object-contain transition-transform"
                    style={{ transform: `rotate(${p.rotationDegrees}deg)` }}
                  />
                )}
                <span className="absolute top-2 left-2 rounded-md bg-slate-900/75 px-2 py-0.5 text-[10px] font-bold text-white">
                  Page {idx + 1}
                </span>
              </div>

              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-slate-800">{p.file.name}</div>
                <div className="text-[11px] text-slate-400">
                  {(p.file.size / 1024).toFixed(0)} KB
                  {p.rotationDegrees > 0 ? ` • Rotated ${p.rotationDegrees}°` : ''}
                </div>
              </div>

              <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-100">
                <div className="flex items-center gap-1">
                  {!p.isPdf && (
                    <Button
                      size="xs"
                      variant="ghost"
                      icon={RotateCw}
                      onClick={() => rotatePage(p.id)}
                      title="Rotate 90°"
                    />
                  )}
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={ArrowUp}
                    disabled={idx === 0}
                    onClick={() => movePage(idx, -1)}
                    title="Move up"
                  />
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={ArrowDown}
                    disabled={idx === pages.length - 1}
                    onClick={() => movePage(idx, 1)}
                    title="Move down"
                  />
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={RefreshCw}
                    onClick={() => {
                      setReplacingId(p.id);
                      replaceInputRef.current?.click();
                    }}
                    title="Replace file"
                  />
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={Trash2}
                    onClick={() => removePage(p.id)}
                    title="Remove"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
