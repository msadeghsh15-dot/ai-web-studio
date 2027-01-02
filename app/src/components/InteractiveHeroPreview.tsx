"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookMarked, CheckCircle2, RotateCcw } from "@/components/AppIcon";

const RATINGS = [
  {
    id: "again",
    label: "مرور دوباره",
    interval: "۱۰ دقیقه بعد",
    summary: "این مفهوم نیاز به یک دور مرور کوتاه دیگر دارد تا در حافظه تثبیت شود.",
    tone: "border-line bg-recessed text-ink",
  },
  {
    id: "hard",
    label: "سخت",
    interval: "۱ روز بعد",
    summary: "تفاوت دو حد تماس را شناختید؛ مرور فردا سرعت یادآوری را بالاتر می‌برد.",
    tone: "border-line bg-surface text-ink",
  },
  {
    id: "good",
    label: "خوب",
    interval: "۴ روز بعد",
    summary: "تسلط خوبی دارید؛ فاصله ۴ روزه بهترین نقطه برای جلوگیری از فراموشی است.",
    tone: "border-gold/55 bg-recessed text-brand",
  },
  {
    id: "easy",
    label: "عالی",
    interval: "۷ روز بعد",
    summary: "این مبحث به‌خوبی تثبیت شده و مرور بعدی با فاصله بلندتر انجام می‌شود.",
    tone: "border-brand/40 bg-brand text-white dark:text-[#0C120F]",
  },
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
            تجربه زنده فلش‌کارت علوم پزشکی
          </h2>
          <p className="mt-1 text-sm text-muted">
            کارت نمونه زیر را لمس کنید (یا با صفحه‌کلید انتخاب کنید) تا پاسخ و الگوی مرور هوشمند SM-2 را ببینید.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-recessed px-3 py-1 text-xs font-bold text-ink">
          <BookMarked className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
          پیش‌نمایش نمایشی · بهداشت حرفه‌ای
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
              <span>{flipped ? "پاسخ نمونه" : "پرسش کلیدی نمونه"}</span>
              <span className="inline-flex items-center gap-1 text-brand">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {flipped ? "بازگشت به پرسش" : "لمس برای نمایش پاسخ"}
              </span>
            </div>

            {!flipped ? (
              <div className="mt-4 space-y-3">
                <p className="text-base font-extrabold leading-8 text-ink sm:text-lg">
                  تفاوت کاربردی «حد تماس مجاز میانگین وزنی-زمانی (TLV-TWA)» با «حد تماس کوتاه‌مدت (TLV-STEL)» در ارزیابی مواجهه شغلی چیست؟
                </p>
                <p className="text-xs text-muted">
                  پیش‌نمایش نمایشی · مهندسی بهداشت حرفه‌ای و ایمنی · الگوی ارجاع صفحه جزوه
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <p className="text-sm leading-8 text-ink sm:text-base">
                  TLV-TWA میانگین غلظت مجاز در طول یک شیفت کاری استاندارد (۸ ساعت در روز و ۴۰ ساعت در هفته) است، در حالی که TLV-STEL حداکثر غلظت مجاز برای مواجهه کوتاه‌مدت ۱۵ دقیقه‌ای جهت پیشگیری از تحریک یا آسیب حاد است.
                </p>
                <p className="inline-flex items-center gap-1.5 rounded-xl border border-gold/45 bg-surface px-3 py-1.5 text-xs font-bold text-ink">
                  <BookMarked className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  در درس‌های واقعی، شماره صفحه دقیق جزوه هر استاد همین‌جا درج می‌شود
                </p>
              </div>
            )}
          </button>
        </div>

        <div className="space-y-3 lg:col-span-5">
          <p className="text-xs font-bold text-muted">
            سطح تسلط را انتخاب کنید تا زمان‌بندی پیشنهادی SM-2 نمایش داده شود:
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
                  className={`flex min-h-[48px] flex-col items-center justify-center rounded-2xl border px-3 py-2 text-center transition-colors ${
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
            <div
              role="status"
              aria-live="polite"
              className="space-y-2 rounded-2xl border border-gold/40 bg-recessed p-3.5 text-xs text-ink"
            >
              <p className="flex items-center gap-2 font-extrabold">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-progress" aria-hidden="true" />
                الگوی پیشنهادی مرور بعدی: {activeRating.interval} (نمایشی؛ بدون ذخیره در حالت مهمان)
              </p>
              <p className="leading-6 text-muted">{activeRating.summary}</p>
              <Link
                href="/catalog"
                className="inline-flex min-h-[36px] items-center gap-1 font-bold text-brand hover:underline"
              >
                گام بعدی: مشاهده ۹ درس ترم ۳
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <p className="text-xs leading-6 text-muted">
              این بخش صرفاً پیش‌نمایش نمایشی است و در حالت مهمان ذخیره نمی‌شود؛ پس از ورود دانشجو، صف مرور SM-2 در حساب شما ثبت می‌شود.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
