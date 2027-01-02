"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "@/components/AppIcon";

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
 * SlideDrawer — Accessible RTL side drawer & mobile bottom sheet with native touch swipe-to-dismiss.
 * Preserves inert, focus trap, focus restoration, Escape dismiss, scroll lock, and prefers-reduced-motion.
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

  // Touch swipe-right-to-close state for RTL drawer
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [dragOffset, setDragOffset] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (open) {
      el.removeAttribute("inert");
      setDragOffset(0);
    } else {
      el.setAttribute("inert", "");
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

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
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  const isBottom = side === "bottom";

  function handleTouchStart(e: React.TouchEvent) {
    if (isBottom || !open) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (isBottom || !touchStartRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = Math.abs(t.clientY - touchStartRef.current.y);
    // Only follow deliberate horizontal right-swipe on RTL drawer
    if (dx > 12 && dx > dy * 1.2) {
      setDragOffset(Math.min(dx, 260));
    }
  }

  function handleTouchEnd() {
    if (isBottom || !touchStartRef.current) return;
    touchStartRef.current = null;
    if (dragOffset > 78) {
      setDragOffset(0);
      onClose();
    } else {
      setDragOffset(0);
    }
  }

  const inlineStyle: React.CSSProperties | undefined = isBottom
    ? { paddingBottom: "calc(1.75rem + env(safe-area-inset-bottom, 0px))" }
    : dragOffset > 0
      ? { transform: `translate3d(${dragOffset}px, 0, 0)`, transition: "none" }
      : undefined;

  return (
    <div
      ref={containerRef}
      aria-hidden={!open}
      className={`no-print fixed inset-0 z-50 ${open ? "pointer-events-auto" : "pointer-events-none"}`}
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`drawer-backdrop absolute inset-0 ${open ? "opacity-100" : "opacity-0"}`}
      />

      <div
        ref={dialogRef}
        id={panelId}
        role="dialog"
        aria-modal="true"
        aria-labelledby={autoTitleId}
        data-state={open ? "open" : "closed"}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={
          isBottom
            ? "drawer-sheet-bottom absolute inset-x-0 bottom-0 mx-auto max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-t-[28px] border-t border-gold/45 bg-surface px-5 pb-8 pt-3 shadow-2xl"
            : "drawer-panel-rtl absolute inset-y-0 right-0 flex h-full w-[min(90vw,390px)] flex-col overflow-y-auto border-l border-gold/45 bg-surface p-5 shadow-2xl sm:w-[410px]"
        }
        style={inlineStyle}
      >
        {isBottom && (
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line" aria-hidden="true" />
        )}

        <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
          <div key={`${title}-${subtitle ?? ""}`} className="drawer-title-swap min-w-0">
            <h2 id={autoTitleId} className="text-lg font-extrabold leading-snug text-ink">
              {title}
            </h2>
            {subtitle && <p className="mt-1 truncate text-xs leading-6 text-muted">{subtitle}</p>}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="بستن پنل"
            className="cascade-press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-line bg-recessed text-ink hover:border-brand/45"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-4 flex-1">{children}</div>
      </div>
    </div>
  );
}
