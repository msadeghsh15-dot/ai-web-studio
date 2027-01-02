"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Flame, Pause, Play, RotateCcw, Timer } from "@/components/AppIcon";

export type ExamNightCard = {
  id: string;
  kind: "summary" | "key_point" | "important_q" | "common_mistake" | string;
  content_md: string;
  source_ref: string;
};

const KIND_LABELS: Record<string, string> = {
  summary: "خلاصه طلایی",
  key_point: "نکته کلیدی",
  important_q: "سؤال پرتکرار امتحانی",
  common_mistake: "دام امتحانی",
};

const PRESET_MINUTES = [5, 15, 25] as const;

export default function ExamNightSprintClient({ items }: { items: ExamNightCard[] }) {
  const [minutes, setMinutes] = useState<number>(15);
  const [secondsLeft, setSecondsLeft] = useState<number>(15 * 60);
  const [running, setRunning] = useState<boolean>(false);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  function selectPreset(mins: number) {
    setRunning(false);
    setMinutes(mins);
    setSecondsLeft(mins * 60);
  }

  function toggleChecked(id: string) {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-6">
      {/* Rapid Focus Timer for Exam Night */}
      <section className="luxury-panel rounded-[1.75rem] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-amber">
              <Timer className="h-4 w-4" aria-hidden="true" />
              تایمر تمرکز شب امتحان
            </p>
            <p className="text-3xl font-extrabold tracking-widest text-ink" dir="ltr">
              {mm}:{ss}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PRESET_MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => selectPreset(m)}
                aria-pressed={minutes === m}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold ${
                  minutes === m
                    ? "border-gold/60 bg-recessed text-brand"
                    : "border-line bg-paper text-muted hover:text-ink"
                }`}
              >
                {m.toLocaleString("fa-IR")} دقیقه
              </button>
            ))}

            <button
              type="button"
              onClick={() => setRunning((prev) => !prev)}
              className="btn-luxury-primary inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold"
            >
              {running ? (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" /> توقف
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" /> شروع
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => selectPreset(minutes)}
              aria-label="بازنشانی تایمر"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-recessed text-ink"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* High-Yield Golden Cards */}
      {items.length === 0 ? (
        <section className="luxury-panel flex flex-col items-center gap-3 rounded-[1.75rem] p-8 text-center">
          <Flame className="h-8 w-8 text-amber" aria-hidden="true" />
          <h2 className="text-base font-extrabold text-ink">
            بسته طلایی شب امتحان این درس در حال تکمیل است
          </h2>
          <p className="max-w-md text-sm leading-7 text-muted">
            پس از افزودن جزوه این درس، نکات پرتکرار امتحانی، دام‌های تستی و مرور سریع ۳۰دقیقه‌ای در این صفحه قرار می‌گیرند.
          </p>
        </section>
      ) : (
        <section className="space-y-3">
          <div className="flex items-center justify-between px-1 text-xs font-bold text-muted">
            <span>نکات طلایی شب امتحان</span>
            <span>
              مرورشده: {checkedIds.size.toLocaleString("fa-IR")} از{" "}
              {items.length.toLocaleString("fa-IR")}
            </span>
          </div>

          {items.map((item) => {
            const isDone = checkedIds.has(item.id);
            const label = KIND_LABELS[item.kind] ?? "نکته مهم امتحانی";
            return (
              <article
                key={item.id}
                className={`luxury-card-soft rounded-3xl p-5 transition-opacity ${
                  isDone ? "opacity-70" : "opacity-100"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber/15 px-2.5 py-0.5 text-[11px] font-bold text-amber">
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        {label}
                      </span>
                      {item.source_ref && (
                        <span className="text-[11px] font-bold text-muted">
                          منبع: {item.source_ref}
                        </span>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap text-sm leading-7 text-ink">
                      {item.content_md}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleChecked(item.id)}
                    aria-pressed={isDone}
                    aria-label={isDone ? "برداشتن تیک مرور" : "ثبت به‌عنوان مرورشده"}
                    className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition-colors ${
                      isDone
                        ? "border-progress bg-progress/15 text-progress"
                        : "border-line bg-recessed text-muted hover:text-ink"
                    }`}
                  >
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
