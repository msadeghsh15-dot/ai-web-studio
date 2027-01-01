"use client";

import { useState } from "react";
import { BookMarked, CheckCircle2, RotateCcw } from "lucide-react";

const RATINGS = [
  { id: "again", label: "مرور دوباره", interval: "۱۰ دقیقه بعد", tone: "border-line bg-recessed text-ink" },
  { id: "hard", label: "سخت", interval: "۱ روز بعد", tone: "border-line bg-surface text-ink" },
  { id: "good", label: "خوب", interval: "۴ روز بعد", tone: "border-gold/55 bg-recessed text-brand" },
  { id: "easy", label: "عالی", interval: "۷ روز بعد", tone: "border-brand/40 bg-brand text-white dark:text-[#0C120F]" },
] as const;

export default function InteractiveHeroPreview() {
  const [flipped, setFlipped] = useState(false);
  const [selectedRating, setSelectedRating] = useState<string | null>(null);

  const activeRating = RATINGS.find((r) => r.id === selectedRating);

  return (
    <section
      aria-labelledby="interactive-preview-heading"
      className="luxury-panel rounded-[1.75rem] p-5 sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
        <div>
          <h2 id="interactive-preview-heading" className="text-xl font-extrabold text-ink">
            تجربه زنده فلش‌کارت مستند به جزوه
          </h2>
          <p className="mt-1 text-sm text-muted">
            کارت نمونه زیر را لمس کنید تا پاسخ دقیق و زمان‌بندی مرور هوشمند SM-2 را ببینید.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-recessed px-3 py-1 text-xs font-bold text-ink">
          <BookMarked className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
          پیش‌نمایش تعاملی نمونه
        </span>
      </div>

      <div className="mt-5 grid items-center gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <button
            type="button"
            onClick={() => {
              setFlipped((prev) => !prev);
              if (flipped) setSelectedRating(null);
            }}
            aria-pressed={flipped}
            className="card-interactive group block w-full rounded-3xl border border-line bg-paper p-6 text-right shadow-sm transition-transform"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-muted">
              <span>{flipped ? "پاسخ مستند از جزوه" : "پرسش کلیدی امتحان"}</span>
              <span className="inline-flex items-center gap-1 text-brand">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {flipped ? "بازگشت به پرسش" : "لمس برای نمایش پاسخ"}
              </span>
            </div>

            {!flipped ? (
              <div className="mt-4 space-y-3">
                <p className="text-base font-extrabold leading-8 text-ink sm:text-lg">
                  تفاوت اصلی «اثر بازیابی فعال» (Active Recall) با روخوانی مکرر جزوه در تثبیت حافظه بلندمدت چیست؟
                </p>
                <p className="text-xs text-muted">
                  منبع نمونه: مبانی یادگیری مؤثر · فصل دوم · صفحه ۴۲
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <p className="text-sm leading-8 text-ink sm:text-base">
                  در بازیابی فعال، مغز مجبور به بازسازی مسیر عصبی پاسخ بدون دیدن متن می‌شود؛ این تلاش کنترل‌شده در ترکیب با مرور فاصله‌دار SM-2 نرخ فراموشی شب امتحان را به‌شکل محسوسی کاهش می‌دهد.
                </p>
                <p className="inline-flex items-center gap-1.5 rounded-xl border border-gold/45 bg-surface px-3 py-1.5 text-xs font-bold text-ink">
                  <BookMarked className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  مستند به منبع نمونه: جزوه رسمی · صفحه ۴۲ · بند ۳
                </p>
              </div>
            )}
          </button>
        </div>

        <div className="space-y-3 lg:col-span-5">
          <p className="text-xs font-bold text-muted">
            تسلط خود را بسنجید تا نوبت مرور بعدی تنظیم شود:
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {RATINGS.map((item) => {
              const isSelected = selectedRating === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setFlipped(true);
                    setSelectedRating(item.id);
                  }}
                  aria-pressed={isSelected}
                  className={`flex min-h-[48px] flex-col items-center justify-center rounded-2xl border px-3 py-2 text-center transition-all ${
                    item.tone
                  } ${isSelected ? "ring-2 ring-gold ring-offset-2 ring-offset-surface" : ""}`}
                >
                  <span className="text-xs font-extrabold">{item.label}</span>
                  <span className="mt-0.5 text-[11px] opacity-80">{item.interval}</span>
                </button>
              );
            })}
          </div>

          {activeRating ? (
            <p
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 rounded-2xl border border-gold/40 bg-recessed px-3.5 py-2.5 text-xs font-bold text-ink"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-progress" aria-hidden="true" />
              مرور بعدی این کارت برای {activeRating.interval} برنامه‌ریزی شد.
            </p>
          ) : (
            <p className="text-xs leading-6 text-muted">
              پس از ورود دانشجو، هر پاسخ و زمان مرور به‌صورت امن در حساب شخصی شما ذخیره می‌شود.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
