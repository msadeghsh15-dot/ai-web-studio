"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp } from "@/components/AppIcon";

type OptionItem = { id: string; text: string };
type ZoneHint = { id: string; label: string };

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
        <p className="text-xs font-bold text-muted">
          نقطه صحیح را روی تصویر لمس/کلیک کنید یا یکی از نواحی دسترسی‌پذیر زیر را انتخاب کنید:
        </p>
        {imageUrl && (
          <div className="relative overflow-hidden rounded-2xl border border-line bg-paper">
            <button
              type="button"
              disabled={isBusy}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
                const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
                setPoint({ x, y });
              }}
              aria-label="انتخاب نقطه روی تصویر سؤال"
              className="relative block w-full cursor-crosshair"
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
