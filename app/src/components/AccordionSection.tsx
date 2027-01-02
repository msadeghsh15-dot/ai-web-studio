"use client";

import React, { useState } from "react";

type AccordionSectionProps = {
  title: string;
  subtitle?: string;
  badge?: string | number;
  badgeTone?: "emerald" | "amber" | "rose" | "neutral";
  defaultOpen?: boolean;
  open?: boolean;
  onToggle?: (next: boolean) => void;
  children: React.ReactNode;
  className?: string;
  headerRight?: React.ReactNode;
};

const TONE_MAP = {
  emerald:
    "bg-emerald-500/12 text-emerald-800 border-emerald-500/25 dark:text-emerald-200",
  amber:
    "bg-amber-500/12 text-amber-800 border-amber-500/25 dark:text-amber-200",
  rose: "bg-rose-500/12 text-rose-800 border-rose-500/25 dark:text-rose-200",
  neutral:
    "bg-paper/80 text-ink/75 border-ink/15 dark:text-ink/80",
};

export default function AccordionSection({
  title,
  subtitle,
  badge,
  badgeTone = "emerald",
  defaultOpen = false,
  open: controlledOpen,
  onToggle,
  children,
  className = "",
  headerRight,
}: AccordionSectionProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

  function toggle() {
    const next = !isOpen;
    if (controlledOpen === undefined) setInternalOpen(next);
    onToggle?.(next);
  }

  return (
    <section
      className={`glass-accordion overflow-hidden rounded-[22px] border border-white/55 transition-[box-shadow,border-color] duration-200 ${
        isOpen
          ? "border-brand/30 shadow-[0_18px_40px_-24px_rgba(15,61,49,0.28)]"
          : "hover:border-brand/20"
      } ${className}`.trim()}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={isOpen}
          className="flex min-w-0 flex-1 items-center gap-3 text-right focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 rounded-xl"
        >
          <span
            aria-hidden="true"
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-brand/15 bg-brand/8 text-brand transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
              isOpen ? "rotate-180 bg-brand text-white border-brand" : ""
            }`}
          >
            <span
              className="block h-2 w-2 border-b-2 border-r-2 border-current"
              style={{ transform: "rotate(45deg) translate(-1px, -1px)" }}
            />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-extrabold text-ink sm:text-[15px]">
                {title}
              </h3>
              {badge !== undefined && badge !== null && badge !== "" && (
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-bold ${TONE_MAP[badgeTone]}`}
                >
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs text-ink/65">{subtitle}</p>
            )}
          </div>
        </button>

        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </div>

      <div
        className={`accordion-grid ${isOpen ? "accordion-open" : ""}`}
        aria-hidden={!isOpen}
      >
        <div className="overflow-hidden">
          <div className="border-t border-ink/8 px-4 pb-4 pt-3.5 sm:px-5 sm:pb-5">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
