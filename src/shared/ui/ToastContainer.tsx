import React from 'react';
import { CheckCircle2, XCircle, Info, X } from 'lucide-react';
import { useToastStore, type ToastType } from '@/shared/stores/toastStore';

const STYLES: Record<ToastType, { icon: React.ComponentType<{ className?: string }>; className: string }> = {
  success: { icon: CheckCircle2, className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  error: { icon: XCircle, className: 'bg-rose-50 text-rose-700 border-rose-200' },
  info: { icon: Info, className: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
};

export const ToastContainer: React.FC = () => {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-3 left-3 right-3 sm:left-auto sm:top-4 sm:right-4 z-[120] flex flex-col gap-2 sm:w-full sm:max-w-sm pointer-events-none"
    >
      {toasts.map((t) => {
        const { icon: Icon, className } = STYLES[t.type];
        return (
          <div
            key={t.id}
            role="alert"
            className="pointer-events-auto rounded-xl shadow-lg overflow-hidden"
            style={{ background: 'var(--surface)' }}
          >
            <div className={`flex items-start gap-2.5 px-3.5 py-3 rounded-xl border text-sm font-medium ${className}`}>
              <Icon className="h-4.5 w-4.5 shrink-0 mt-0.5" />
              <span className="flex-1 min-w-0 break-words leading-snug">{t.message}</span>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="shrink-0 p-0.5 rounded opacity-60 hover:opacity-100 transition-opacity"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ToastContainer;
