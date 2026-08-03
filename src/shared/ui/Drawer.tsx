import React from 'react';
import { X } from 'lucide-react';

interface DrawerProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Footer action row (submit/cancel buttons) — rendered outside the scroll area. */
  footer?: React.ReactNode;
  widthClass?: string;
}

/** Slide-in-from-right panel used for create/edit forms across every feature. */
export const Drawer: React.FC<DrawerProps> = ({ title, subtitle, onClose, children, footer, widthClass = 'max-w-lg' }) => (
  <div className="fixed inset-0 z-50 flex justify-end">
    <div onClick={onClose} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" />
    <div className={`relative w-full ${widthClass} bg-white h-full shadow-2xl flex flex-col`}>
      <div className="flex justify-between items-start gap-4 px-6 py-4 border-b border-slate-200 shrink-0">
        <div>
          <h2 className="text-lg font-bold text-slate-800">{title}</h2>
          {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 shrink-0">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

      {footer && <div className="shrink-0 px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2">{footer}</div>}
    </div>
  </div>
);

export default Drawer;
