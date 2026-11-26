import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { exitDelay } from '@/shared/lib/motion';

interface DrawerProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  /** Footer action row (submit/cancel buttons) — rendered outside the scroll area. */
  footer?: React.ReactNode;
  /**
   * Upper bound on the panel width. The panel is also floored at 50% of the
   * viewport (see MIN_WIDTH below), so this only takes effect once it exceeds
   * that floor — a `max-w-lg` drawer is 512px on a laptop but half the screen
   * on a wide monitor.
   */
  widthClass?: string;
}

/**
 * The panel never occupies less than half the screen.
 *
 * Expressed as a min-width rather than by raising every caller's `widthClass`,
 * because the two constraints answer different questions: widthClass caps how
 * wide a given form is allowed to get, this guarantees the panel is worth
 * opening at all on a wide monitor. Where they conflict CSS resolves in favour
 * of min-width, which is the behaviour we want — the floor wins.
 *
 * It self-limits on small screens: 50vw only exceeds `max-w-lg` (512px) past a
 * 1024px viewport, so phones and tablets are untouched and keep rendering the
 * drawer at full width.
 */
const MIN_WIDTH = 'min-w-[50vw]';

/**
 * Slide-in-from-right panel used for create/edit forms across every feature.
 *
 * ── Motion ─────────────────────────────────────────────────────────────────
 * Callers render this as `{open && <Drawer …/>}`, so by the time they flip that
 * flag the element is already gone and there is nothing left to animate out.
 * The exit is therefore owned here: `onClose` is intercepted, the panel is
 * animated off-screen, and the caller's handler runs once the transition has
 * finished — unmounting exactly as it always did. That keeps the animation in
 * this file instead of asking 29 call sites to hold a drawer mounted while it
 * leaves.
 *
 * The enter transition needs the panel painted off-screen *before* the class
 * flips, or the browser has no start value to interpolate from and the drawer
 * just appears. Hence the rAF: mount closed, open on the next frame.
 *
 * Reduced-motion users get no movement and no delay — skipping the animation
 * but keeping the 200ms wait would only feel broken.
 *
 * ── Colour ─────────────────────────────────────────────────────────────────
 * Painted from the semantic theme tokens (--surface/--border/--body/...) rather
 * than slate-* utilities, the way the shell components are: `text-slate-400`
 * had no dark override at all, and a panel is exactly the kind of surface whose
 * colour should follow the theme rather than be restated per component.
 *
 * The left border is not decoration. Elevation in light mode comes from the
 * drop shadow, but a shadow is invisible against a near-black page — in dark
 * mode the edge is the only thing separating a zinc-900 panel from the
 * zinc-950 behind it.
 */
export const Drawer: React.FC<DrawerProps> = ({ title, subtitle, onClose, children, footer, widthClass = 'max-w-lg' }) => {
  const [entered, setEntered] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => {
      cancelAnimationFrame(frame);
      if (timer.current !== undefined) window.clearTimeout(timer.current);
    };
  }, []);

  const requestClose = useCallback(() => {
    // A second dismissal mid-exit must not queue another unmount.
    if (leaving) return;
    setLeaving(true);
    timer.current = window.setTimeout(onClose, exitDelay());
  }, [leaving, onClose]);

  // Escape is how a dialog is expected to close, and it costs nothing now that
  // every dismissal routes through one place.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [requestClose]);

  const open = entered && !leaving;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={requestClose}
        aria-hidden
        className={`fixed inset-0 backdrop-blur-sm transition-opacity duration-200 ease-out
                    motion-reduce:transition-none ${open ? 'opacity-100' : 'opacity-0'}`}
        style={{ background: 'var(--overlay)' }}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative w-full ${widthClass} ${MIN_WIDTH} h-full shadow-2xl flex flex-col border-l
                    transform transition-transform duration-200 ease-out will-change-transform
                    motion-reduce:transition-none ${open ? 'translate-x-0' : 'translate-x-full'}`}
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div
          className="flex justify-between items-start gap-4 px-4 sm:px-6 py-4 border-b shrink-0"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="min-w-0">
            <h2 className="text-lg font-bold truncate" style={{ color: 'var(--body)' }}>
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs mt-0.5" style={{ color: 'var(--muted-text)' }}>
                {subtitle}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={requestClose}
            aria-label="Close"
            className="p-1.5 rounded-lg shrink-0 transition-colors text-(--muted-text)
                       hover:bg-(--muted) hover:text-(--body)
                       focus:outline-none focus-visible:ring-2 focus-visible:ring-(--indigo-600)"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 sm:py-5">{children}</div>

        {footer && (
          <div
            className="shrink-0 px-4 sm:px-6 py-4 border-t flex items-center justify-end gap-2 flex-wrap"
            style={{ borderColor: 'var(--border)' }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Drawer;
