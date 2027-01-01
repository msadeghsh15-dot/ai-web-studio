"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";

type OptionItem = { id: string; text: string };
type ZoneHint = { id: string; label: string };
const clampPercent = (value: number) => Math.min(100, Math.max(0, Math.round(value * 10) / 10));

/**
 * Keyboard-accessible & mobile-first (44px targets) interactive widgets for the 4 advanced
 * question types: image, matching, ordering, and image_hotspot.
 */
export default function AdvancedQuestionWidget({
  questionId,
  qType,
  promptPayload,
  isBusy,
  onSubmit,
}: {
  questionId: string;
  qType: string;
  promptPayload: Record<string, unknown>;
  isBusy: boolean;
  onSubmit: (submitted: Record<string, unknown>) => void;
}) {
  // 1) IMAGE QUESTION
  const [imageText, setImageText] = useState("");

  // 2) MATCHING QUESTION
  const leftItems = Array.isArray(promptPayload?.left)
    ? (promptPayload.left as OptionItem[])
    : [];
  const rightItems = Array.isArray(promptPayload?.right)
    ? (promptPayload.right as OptionItem[])
    : [];
  const [pairs, setPairs] = useState<Record<string, string>>({});

  // 3) ORDERING QUESTION
  const initialOrderItems = Array.isArray(promptPayload?.items)
    ? (promptPayload.items as OptionItem[])
    : [];
  const [ordered, setOrdered] = useState<OptionItem[]>(initialOrderItems);

  // 4) IMAGE HOTSPOT QUESTION
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const zoneChoices = Array.isArray(promptPayload?.zone_choices)
    ? (promptPayload.zone_choices as ZoneHint[])
    : [];

  const imageUrl =
    typeof promptPayload?.image_url === "string" ? promptPayload.image_url : null;
  const imageOptions = Array.isArray(promptPayload?.options)
    ? (promptPayload.options as OptionItem[])
    : [];

  if (qType === "image") {
    return (
      <div className="space-y-3">
        {imageUrl && (
          <div className="overflow-hidden rounded-2xl border border-line bg-paper p-2">
            <img
              src={imageUrl}
              alt="تصویر سؤال"
              loading="lazy"
              className="mx-auto max-h-72 w-auto rounded-xl object-contain"
            />
          </div>
        )}
        {imageOptions.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {imageOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={isBusy}
                onClick={() => onSubmit({ option_id: opt.id })}
                className="min-h-[44px] rounded-xl border border-line bg-paper px-3 py-2 text-right text-sm transition-colors hover:border-brand disabled:opacity-60"
              >
                <strong className="ml-1">{opt.id})</strong> {opt.text}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id={`img-ans-${questionId}`}
              aria-label="پاسخ سؤال تصویری"
              type="text"
              value={imageText}
              onChange={(e) => setImageText(e.target.value)}
              placeholder="پاسخ خود را بر اساس تصویر بنویسید..."
              className="min-h-[44px] flex-1 rounded-xl border border-line bg-paper px-3 text-sm"
            />
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onSubmit({ text: imageText })}
              className="btn-luxury-primary min-h-[44px] rounded-xl px-4 text-sm font-bold disabled:opacity-60"
            >
              {isBusy ? "در حال بررسی..." : "ثبت و بررسی"}
            </button>
          </div>
        )}
      </div>
    );
  }

  if (qType === "matching") {
    return (
      <div className="space-y-3">
        <p className="text-xs font-bold text-muted">هر مورد ستون راست را به گزینه متناظرش وصل کنید:</p>
        <div className="space-y-2">
          {leftItems.map((left) => (
            <div
              key={left.id}
              className="flex flex-col gap-2 rounded-2xl border border-line bg-paper p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <label htmlFor={`match-${questionId}-${left.id}`} className="text-sm font-bold text-ink">
                {left.text}
              </label>
              <select
                id={`match-${questionId}-${left.id}`}
                value={pairs[left.id] ?? ""}
                onChange={(e) => setPairs((prev) => ({ ...prev, [left.id]: e.target.value }))}
                className="min-h-[44px] rounded-xl border border-line bg-surface px-3 text-xs font-bold text-ink"
              >
                <option value="">انتخاب گزینه متناظر...</option>
                {rightItems.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.text}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <button
          type="button"
          disabled={isBusy || leftItems.length === 0}
          onClick={() => onSubmit({ pairs })}
          className="btn-luxury-primary min-h-[44px] rounded-xl px-5 text-sm font-bold disabled:opacity-60"
        >
          {isBusy ? "در حال بررسی..." : "ثبت و بررسی تطبیق"}
        </button>
      </div>
    );
  }

  if (qType === "ordering") {
    function moveItem(index: number, delta: -1 | 1) {
      const target = index + delta;
      if (target < 0 || target >= ordered.length) return;
      const copy = [...ordered];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      setOrdered(copy);
    }

    return (
      <div className="space-y-3">
        <p className="text-xs font-bold text-muted">
          موارد را با دکمه‌های بالا و پایین به ترتیب صحیح مرتب کنید (کاملاً قابل استفاده با صفحه‌کلید):
        </p>
        <ol className="space-y-2">
          {ordered.map((item, idx) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-paper px-3 py-2"
            >
              <span className="text-sm font-bold text-ink">
                <span className="ml-2 text-xs text-muted">{idx + 1}.</span>
                {item.text}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveItem(idx, -1)}
                  aria-label={`انتقال «${item.text}» به بالا`}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line bg-surface text-ink disabled:opacity-40"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={idx === ordered.length - 1}
                  onClick={() => moveItem(idx, 1)}
                  aria-label={`انتقال «${item.text}» به پایین`}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line bg-surface text-ink disabled:opacity-40"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ol>
        <button
          type="button"
          disabled={isBusy || ordered.length === 0}
          onClick={() => onSubmit({ order: ordered.map((i) => i.id) })}
          className="btn-luxury-primary min-h-[44px] rounded-xl px-5 text-sm font-bold disabled:opacity-60"
        >
          {isBusy ? "در حال بررسی..." : "ثبت و بررسی ترتیب"}
        </button>
      </div>
    );
  }

  if (qType === "image_hotspot") {
    return (
      <div className="space-y-3">
        <p id={`hotspot-help-${questionId}`} className="text-xs font-bold leading-6 text-muted">
          نقطه را با لمس یا کلیک انتخاب کنید. برای صفحه‌کلید، روی تصویر Tab کنید و با کلیدهای جهت‌دار جابه‌جا شوید؛ Shift همراه جهت‌دار گام ظریف ۱٪ می‌دهد. اگر نقطه‌ای انتخاب نشده باشد، Enter نقطهٔ مرکزی را می‌گذارد. ناحیه‌های پیشنهادی زیر هم قابل انتخاب‌اند.
        </p>
        {imageUrl && (
          <div className="relative overflow-hidden rounded-2xl border border-line bg-paper">
            <button
              type="button"
              disabled={isBusy}
              onClick={(e) => {
                if (e.detail === 0) {
                  setPoint((current) => current ?? { x: 50, y: 50 });
                  return;
                }
                const rect = e.currentTarget.getBoundingClientRect();
                const x = clampPercent(((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100);
                const y = clampPercent(((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100);
                setPoint({ x, y });
              }}
              onKeyDown={(e) => {
                const step = e.shiftKey ? 1 : 5;
                const delta = {
                  ArrowLeft: { x: -step, y: 0 },
                  ArrowRight: { x: step, y: 0 },
                  ArrowUp: { x: 0, y: -step },
                  ArrowDown: { x: 0, y: step },
                }[e.key];
                if (!delta) return;
                e.preventDefault();
                setPoint((current) => {
                  const base = current ?? { x: 50, y: 50 };
                  return { x: clampPercent(base.x + delta.x), y: clampPercent(base.y + delta.y) };
                });
              }}
              aria-label={point ? `نقطه انتخاب‌شده روی تصویر: ${point.x} درصد از چپ و ${point.y} درصد از بالا` : "انتخاب نقطه روی تصویر سؤال"}
              aria-describedby={`hotspot-help-${questionId}`}
              className="relative block w-full cursor-crosshair focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <img
                src={imageUrl}
                alt="تصویر تعاملی سؤال"
                loading="lazy"
                className="block max-h-80 w-full object-contain"
              />
              {point && (
                <span
                  style={{ left: `${point.x}%`, top: `${point.y}%` }}
                  className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-amber shadow-md"
                />
              )}
            </button>
          </div>
        )}

        {point && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onSubmit({ x: point.x, y: point.y })}
            className="btn-luxury-primary min-h-[44px] rounded-xl px-5 text-sm font-bold disabled:opacity-60"
          >
            {isBusy ? "در حال بررسی..." : `ثبت نقطه انتخاب‌شده (${point.x}%, ${point.y}%)`}
          </button>
        )}

        {zoneChoices.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {zoneChoices.map((z) => (
              <button
                key={z.id}
                type="button"
                disabled={isBusy}
                onClick={() => onSubmit({ zone_id: z.id })}
                className="min-h-[44px] rounded-xl border border-line bg-paper px-3.5 text-xs font-bold text-ink transition-colors hover:border-brand disabled:opacity-60"
              >
                {z.label}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
}
