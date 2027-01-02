"use client";

import { useState } from "react";
import { CheckCircle2, FileUp, Loader2, ShieldCheck } from "@/components/AppIcon";

export type UploadCourseOption = {
  id: string;
  title: string;
  instructor_name?: string;
};

export default function NotesUploadPanel({ courses }: { courses: UploadCourseOption[] }) {
  const [courseId, setCourseId] = useState(courses[0]?.id ?? "");
  const [noteType, setNoteType] = useState<"professor_note" | "student_handwritten" | "ai_summary">(
    "ai_summary"
  );
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!courseId || !title.trim() || !file) {
      setStatusMsg({ kind: "err", text: "لطفاً درس، عنوان جزوه و فایل PDF را کامل انتخاب کنید." });
      return;
    }

    setSubmitting(true);
    setStatusMsg(null);
    try {
      const fd = new FormData();
      fd.append("courseId", courseId);
      fd.append("noteType", noteType);
      fd.append("title", title.trim());
      fd.append("summary", summary.trim());
      fd.append("file", file);

      const res = await fetch("/api/professor/notes/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "خطا در آپلود جزوه.");
      }

      setStatusMsg({
        kind: "ok",
        text: `جزوه «${data.note?.title ?? title}» با تمام تصاویر و نمودارها در کتابخانه امن منتشر شد.`,
      });
      setTitle("");
      setSummary("");
      setFile(null);
    } catch (err) {
      setStatusMsg({
        kind: "err",
        text: err instanceof Error ? err.message : "خطا در آپلود فایل PDF.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="luxury-panel rounded-[1.75rem] p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-ink">
            <FileUp className="h-5 w-5 text-brand" aria-hidden="true" />
            آپلود مستقیم جزوه PDF (با تمام تصاویر و نمودارها)
          </h2>
          <p className="mt-1 text-xs text-muted">
            فایل در فضای خصوصی ذخیره می‌شود و برای دانشجویان فقط روی نمایشگر امن Canvas با واترمارک پویا باز می‌شود.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-gold/45 bg-recessed px-3 py-1 text-[11px] font-bold text-brand">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          حداکثر ۵۰ مگابایت · PDF
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5 text-xs font-bold text-ink">
          <span>انتخاب درس</span>
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            required
            className="min-h-[46px] w-full rounded-xl border border-line bg-paper px-3 text-sm font-bold text-ink"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
                {c.instructor_name ? ` — ${c.instructor_name}` : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1.5 text-xs font-bold text-ink">
          <span>نوع جزوه (تب نمایش)</span>
          <select
            value={noteType}
            onChange={(e) =>
              setNoteType(e.target.value as "professor_note" | "student_handwritten" | "ai_summary")
            }
            className="min-h-[46px] w-full rounded-xl border border-line bg-paper px-3 text-sm font-bold text-ink"
          >
            <option value="professor_note">جزوه استاد</option>
            <option value="student_handwritten">جزوه دست‌نویس دانشجو</option>
            <option value="ai_summary">جزوه AI</option>
          </select>
        </label>

        <label className="space-y-1.5 text-xs font-bold text-ink sm:col-span-2">
          <span>عنوان جزوه</span>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثلاً: راهنمای جامع استاندارد ایزو ۱۴۰۰۱ (ISO 14001:2015)"
            className="min-h-[46px] w-full rounded-xl border border-line bg-paper px-3.5 text-sm text-ink"
          />
        </label>

        <label className="space-y-1.5 text-xs font-bold text-ink sm:col-span-2">
          <span>توضیح کوتاه (اختیاری)</span>
          <input
            type="text"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="خلاصه یک‌خطی مباحث این جزوه..."
            className="min-h-[46px] w-full rounded-xl border border-line bg-paper px-3.5 text-sm text-ink"
          />
        </label>

        <label className="space-y-1.5 text-xs font-bold text-ink sm:col-span-2">
          <span>انتخاب فایل PDF اصلی</span>
          <input
            type="file"
            accept="application/pdf,.pdf"
            required
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full rounded-xl border border-dashed border-gold/60 bg-recessed/60 p-3 text-xs text-ink file:ml-3 file:rounded-lg file:border-0 file:bg-[#0E3B2E] file:px-3 file:py-2 file:text-xs file:font-bold file:text-[#FFFDF7]"
          />
        </label>

        {statusMsg && (
          <p
            role="status"
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold sm:col-span-2 ${
              statusMsg.kind === "ok"
                ? "border-progress/50 bg-progress/10 text-progress"
                : "border-amber/50 bg-amber/10 text-amber"
            }`}
          >
            {statusMsg.kind === "ok" && <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
            {statusMsg.text}
          </p>
        )}

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={submitting || courses.length === 0}
            className="btn-luxury-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-6 text-sm font-extrabold disabled:opacity-50 sm:w-auto"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                در حال آپلود امن...
              </>
            ) : (
              <>
                <FileUp className="h-4 w-4" aria-hidden="true" />
                آپلود و انتشار در بخش جزوات
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
