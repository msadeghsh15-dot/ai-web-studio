"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

interface SlideDrawerProps {
  id?: string;
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  side?: "right" | "bottom";
  children: React.ReactNode;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * SlideDrawer — Accessible RTL side drawer & mobile bottom sheet.
 * Implements Muse Round 34 & Cue Round 34 accessibility fixes:
 * - inert attribute when closed (removes hidden links/buttons from Tab order)
 * - initial focus management, Tab/Shift+Tab focus trap, and focus restoration to trigger
 * - unique panel id for aria-controls, aria-hidden backdrop, Escape dismiss, scroll lock
 */
export default function SlideDrawer({
  id,
  open,
  onClose,
  title,
  subtitle,
  side = "right",
  children,
}: SlideDrawerProps) {
  const autoTitleId = useId();
  const autoPanelId = useId();
  const panelId = id ?? autoPanelId;

  const containerRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Manage inert attribute safely across React 18/19 and all browsers
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (open) {
      el.removeAttribute("inert");
    } else {
      el.setAttribute("inert", "");
    }
  }, [open]);

  // Focus trap, Escape dismiss, scroll lock, and focus restoration
  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move focus inside dialog on open
    const focusTimer = window.requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((node) => node.offsetParent !== null);

        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey) {
          if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
            event.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      // Restore focus to the triggering element on close
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  const isBottom = side === "bottom";

  return (
    <div
      ref={containerRef}
      aria-hidden={!open}
      className={`no-print fixed inset-0 z-50 ${open ? "pointer-events-auto" : "pointer-events-none"}`}
    >
      {/* Decorative backdrop — mouse/touch dismiss only; keyboard uses Escape or close button */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`drawer-backdrop absolute inset-0 ${open ? "opacity-100" : "opacity-0"}`}
      />

      {/* Drawer dialog surface */}
      <div
        ref={dialogRef}
        id={panelId}
        role="dialog"
        aria-modal="true"
        aria-labelledby={autoTitleId}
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
            <h2 id={autoTitleId} className="text-lg font-extrabold leading-snug text-ink">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-xs leading-6 text-muted">{subtitle}</p>}
          </div>
          <button
            ref={closeBtnRef}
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
