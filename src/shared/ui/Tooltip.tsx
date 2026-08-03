import React, { useState } from 'react';

interface TooltipProps {
  label: string;
  /** Which side of the wrapped element the tooltip appears on. */
  side?: 'right' | 'bottom';
  /** Render children without any tooltip behaviour. */
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Lightweight hover tooltip. Uses fixed positioning so it is never clipped
 * by scrollable ancestors (e.g. the sidebar nav).
 */
export const Tooltip: React.FC<TooltipProps> = ({ label, side = 'right', disabled, className, children }) => {
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);

  const show = (e: React.MouseEvent<HTMLDivElement>) => {
    if (disabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setCoords(
      side === 'right'
        ? { top: rect.top + rect.height / 2, left: rect.right + 12 }
        : { top: rect.bottom + 10, left: rect.left + rect.width / 2 }
    );
  };

  const hide = () => setCoords(null);

  return (
    <div className={className ?? 'flex'} onMouseEnter={show} onMouseLeave={hide}>
      {children}
      {coords && !disabled && (
        <div
          role="tooltip"
          className="tooltip-pop fixed z-[70] pointer-events-none"
          style={{
            top: coords.top,
            left: coords.left,
            transform: side === 'right' ? 'translateY(-50%)' : 'translateX(-50%)'
          }}
        >
          <div className="relative px-2.5 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-medium whitespace-nowrap shadow-xl shadow-slate-900/20 border border-slate-700/60">
            {label}
            <span
              className={`absolute h-2 w-2 rotate-45 bg-slate-800 border-slate-700/60 ${
                side === 'right'
                  ? 'left-0 top-1/2 -translate-y-1/2 -translate-x-1/2 border-l border-b'
                  : 'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 border-l border-t'
              }`}
            />
          </div>
        </div>
      )}
    </div>
  );
};
