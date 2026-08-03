import { useState, useRef, useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { MoreVertical } from "lucide-react";

const LuMoreVertical = MoreVertical as any;

// A single trigger button that opens a small menu of row actions. Flips to
// open upward instead of downward when there isn't enough viewport space
// below the trigger (e.g. rows near the bottom of the table).
export type RowMenuVariant = "default" | "danger" | "success" | "info";

export interface RowMenuAction {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  variant?: RowMenuVariant;
  /** Visually dimmed + non-interactive, for actions unavailable in the current row's state. */
  disabled?: boolean;
  /** Draws a divider below this item — use on the last item of a logical group. */
  separatorAfter?: boolean;
  /** Fired on hover/focus — use to prefetch a lazy chunk this action opens. */
  onHover?: () => void;
}

const ROW_MENU_VARIANT_COLOR: Record<RowMenuVariant, string> = {
  default: "var(--body)",
  danger: "#EF4444",
  success: "#16A34A",
  info: "#3B82F6",
};

export function RowActionsMenu({
  actions,
  width = 168,
  itemHeight = 34,
}: {
  actions: RowMenuAction[];
  /** Menu width in px — widen for actions with bulkier icon badges/labels. */
  width?: number;
  /** Estimated per-item height in px, used only to decide up/down flip. */
  itemHeight?: number;
}) {
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<"down" | "up">("down");
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const MENU_WIDTH = width;
  const EST_ITEM_HEIGHT = itemHeight;

  const openMenu = () => {
    const btn = btnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const estMenuHeight = actions.length * EST_ITEM_HEIGHT + 8;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const shouldOpenUp = spaceBelow < estMenuHeight && spaceAbove > spaceBelow;

    setPlacement(shouldOpenUp ? "up" : "down");
    setCoords({
      top: shouldOpenUp ? rect.top - 6 : rect.bottom + 6,
      left: Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - 8),
    });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current?.contains(e.target as Node) || btnRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    const handleClose = () => setOpen(false);
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("scroll", handleClose, true);
    window.addEventListener("resize", handleClose);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("scroll", handleClose, true);
      window.removeEventListener("resize", handleClose);
    };
  }, [open]);

  const portalRoot = typeof document !== "undefined" ? document.getElementById("modal-root") ?? document.body : null;

  return (
    <>
      <button
        ref={btnRef}
        onClick={() => (open ? setOpen(false) : openMenu())}
        title="Actions"
        className="p-1.5 rounded-md border transition hover:opacity-85"
        style={{ background: "var(--surface)", borderColor: "var(--border)", color: "var(--body)" }}
      >
        <LuMoreVertical className="w-3.5 h-3.5" />
      </button>

      {portalRoot && coords && createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={menuRef}
              className="fixed rounded-lg border shadow-lg overflow-hidden z-[60]"
              style={{
                top: placement === "down" ? coords.top : undefined,
                bottom: placement === "up" ? window.innerHeight - coords.top : undefined,
                left: coords.left,
                width: MENU_WIDTH,
                background: "var(--surface)",
                borderColor: "var(--border)",
                transformOrigin: placement === "down" ? "top right" : "bottom right",
              }}
              initial={{ opacity: 0, scale: 0.94, y: placement === "down" ? -6 : 6 }}
              animate={{ opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 420, damping: 30 } }}
              exit={{ opacity: 0, scale: 0.96, y: placement === "down" ? -4 : 4, transition: { duration: 0.14, ease: "easeIn" } }}
            >
              {actions.map((action, i) => (
                <button
                  key={i}
                  disabled={action.disabled}
                  onClick={() => { action.onClick(); setOpen(false); }}
                  onMouseEnter={action.onHover}
                  onFocus={action.onHover}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-left hover:opacity-80 transition-opacity disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:opacity-40"
                  style={{
                    color: ROW_MENU_VARIANT_COLOR[action.variant ?? "default"],
                    borderBottom: action.separatorAfter ? "1px solid var(--divider)" : undefined,
                  }}
                >
                  {action.icon}
                  {action.label}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>,
        portalRoot,
      )}
    </>
  );
}

export default RowActionsMenu;
