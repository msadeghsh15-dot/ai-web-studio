"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Megaphone, X } from "@/components/AppIcon";

type Announcement = {
  id: string;
  title: string;
  body: string;
  variant: "info" | "warning" | "success";
};

export default function GlobalAnnouncementBanner() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/site/public", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data.announcements)) {
          setAnnouncements(data.announcements);
        }
      } catch {
        // Ignore transient fetch errors
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const visible = announcements.filter((a) => !dismissedIds.has(a.id));
  if (visible.length === 0) return null;

  return (
    <div className="no-print border-b border-gold/45 bg-[#0E3B2E] text-[#FFFDF7]">
      <div className="mx-auto max-w-6xl divide-y divide-[#FFFDF7]/15 px-4 md:px-6">
        {visible.map((item) => {
          const Icon =
            item.variant === "warning"
              ? AlertTriangle
              : item.variant === "success"
                ? CheckCircle2
                : Megaphone;
          return (
            <div key={item.id} className="flex items-start justify-between gap-3 py-2.5 text-xs">
              <div className="flex items-start gap-2.5">
                <Icon
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    item.variant === "warning" ? "text-[#F2C97D]" : "text-[#D9B36A]"
                  }`}
                  aria-hidden="true"
                />
                <p className="leading-6">
                  <strong className="font-extrabold text-[#FFFDF7]">{item.title}</strong>
                  {item.body ? <span className="mr-1.5 text-[#FFFDF7]/85">— {item.body}</span> : null}
                </p>
              </div>
              <button
                type="button"
                aria-label="بستن اعلان"
                onClick={() => setDismissedIds((prev) => new Set(prev).add(item.id))}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#FFFDF7]/75 hover:bg-[#FFFDF7]/10 hover:text-[#FFFDF7]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
