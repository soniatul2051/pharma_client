import React from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  widthClass?: string;
}

export const Modal: React.FC<ModalProps> = ({ title, onClose, children, footer, widthClass = 'max-w-md' }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
    <div onClick={onClose} className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" />
    <div className={`relative w-full ${widthClass} bg-white rounded-2xl shadow-2xl flex flex-col max-h-[90vh]`}>
      <div className="flex justify-between items-center gap-4 px-5 py-4 border-b border-slate-200 shrink-0">
        <h2 className="text-base font-bold text-slate-800">{title}</h2>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 shrink-0">
          <X className="h-4.5 w-4.5" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      {footer && <div className="shrink-0 px-5 py-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">{footer}</div>}
    </div>
  </div>
);

export default Modal;
