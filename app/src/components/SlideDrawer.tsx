"use client";

import { useEffect, useId } from "react";
import { X } from "lucide-react";

interface SlideDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  side?: "right" | "bottom";
  children: React.ReactNode;
}

/**
 * SlideDrawer — Accessible RTL side drawer & mobile bottom sheet.
 * Uses GPU-only transform + opacity with --ease-drawer (animate skill),
 * Escape-to-close, backdrop dismiss, and body scroll lock.
 */
export default function SlideDrawer({
  open,
  onClose,
  title,
  subtitle,
  side = "right",
  children,
}: SlideDrawerProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const isBottom = side === "bottom";

  return (
    <div
      aria-hidden={!open}
      className={`no-print fixed inset-0 z-50 ${open ? "pointer-events-auto" : "pointer-events-none"}`}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className={`drawer-backdrop absolute inset-0 ${open ? "opacity-100" : "opacity-0"}`}
      />

      {/* Drawer surface */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-state={open ? "open" : "closed"}
        className={
          isBottom
            ? "drawer-sheet-bottom absolute inset-x-0 bottom-0 mx-auto max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-t-[28px] border-t border-gold/45 bg-surface px-5 pb-8 pt-3 shadow-2xl"
            : "drawer-panel-rtl absolute inset-y-0 right-0 flex h-full w-[min(86vw,340px)] flex-col overflow-y-auto border-l border-gold/40 bg-surface p-5 shadow-2xl"
        }
        style={isBottom ? { paddingBottom: "calc(1.75rem + env(safe-area-inset-bottom, 0px))" } : undefined}
      >
        {isBottom && (
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line" aria-hidden="true" />
        )}

        <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-extrabold leading-snug text-ink">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-xs leading-6 text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن پنل"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-line bg-recessed text-ink transition-colors hover:border-brand/40"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex-1">{children}</div>
      </div>
    </div>
  );
}
