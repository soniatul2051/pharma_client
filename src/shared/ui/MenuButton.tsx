import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from './Button';

export interface MenuButtonItem {
  label: string;
  /** Second line, for distinguishing items that act on different data. */
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
  onClick: () => void;
}

/**
 * A header button that opens a short list of choices — for when one action
 * ("Export") applies to more than one dataset on the same page, and two or
 * three top-level buttons per action would crowd the header.
 *
 * Distinct from ExportMenu, which picks a *file format* for one dataset and
 * downloads it directly; this picks *which* dataset and hands back to the
 * caller. Same outside-click behaviour.
 */
export const MenuButton: React.FC<{
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  items: MenuButtonItem[];
  variant?: 'primary' | 'secondary';
}> = ({ label, icon, items, variant = 'secondary' }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <Button variant={variant} icon={icon} onClick={() => setOpen((v) => !v)}>
        {label}
        <ChevronDown className={`h-3.5 w-3.5 ml-1 transition-transform ${open ? 'rotate-180' : ''}`} />
      </Button>

      {open && (
        <div className="absolute right-0 mt-1.5 z-30 w-60 rounded-xl border border-slate-200 bg-white shadow-lg overflow-hidden py-1">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
                className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 flex items-start gap-2.5 transition-colors"
              >
                {Icon && <Icon className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-400" />}
                <span>
                  <span className="block text-xs font-semibold text-slate-700">{item.label}</span>
                  {item.hint && <span className="block text-[11px] text-slate-400 mt-0.5">{item.hint}</span>}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MenuButton;
