"use client";

import { useState } from "react";
import { BookOpen, Building2, FileImage, FileText, Layers, Trash2 } from "lucide-react";

type NoteSummary = {
  id: string;
  title: string;
  noteType: "professor_note" | "student_handwritten" | "ai_summary";
  courseTitle: string;
  hasPdf: boolean;
  status: string;
  createdAt: string;
};

function noteTypeLabel(t: NoteSummary["noteType"]): string {
  if (t === "professor_note") return "جزوه استاد";
  if (t === "student_handwritten") return "دست‌نویس دانشجو";
  return "جزوه AI";
}

export default function AdminSiteClient({
  counts,
  initialNotes,
}: {
  counts: { majors: number; semesters: number; courses: number; notes: number };
  initialNotes: NoteSummary[];
}) {
  const [notes, setNotes] = useState(initialNotes);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleDelete(noteId: string) {
    setDeletingId(noteId);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/notes/${noteId}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "خطا در حذف جزوه.");
      }
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      setMsg("جزوه و فایل PDF آن با موفقیت حذف شد.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "خطا در حذف.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Site Structure KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="luxury-card-soft rounded-2xl p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-bold">رشته‌ها</span>
            <Building2 className="h-4 w-4 text-brand" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">
            {counts.majors.toLocaleString("fa-IR")}
          </p>
        </div>

        <div className="luxury-card-soft rounded-2xl p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-bold">ترم‌ها</span>
            <Layers className="h-4 w-4 text-brand" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">
            {counts.semesters.toLocaleString("fa-IR")}
          </p>
        </div>

        <div className="luxury-card-soft rounded-2xl p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-bold">دروس</span>
            <BookOpen className="h-4 w-4 text-brand" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">
            {counts.courses.toLocaleString("fa-IR")}
          </p>
        </div>

        <div className="luxury-card-soft rounded-2xl p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-bold">جزوات ثبت‌شده</span>
            <FileText className="h-4 w-4 text-brand" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">
            {notes.length.toLocaleString("fa-IR")}
          </p>
        </div>
      </div>

      {msg && (
        <p
          role="status"
          className="rounded-2xl border border-brand/40 bg-surface px-4 py-3 text-xs font-bold text-brand"
        >
          {msg}
        </p>
      )}

      {/* Published Notes List */}
      <section className="luxury-panel rounded-3xl p-5 sm:p-6">
        <h2 className="text-base font-extrabold text-ink">
          جزوات ثبت‌شده در سایت ({notes.length.toLocaleString("fa-IR")})
        </h2>

        {notes.length === 0 ? (
          <p className="mt-3 text-xs text-muted">
            هنوز جزوه‌ای آپلود نشده است. از فرم بالا اولین فایل PDF مصور را آپلود کنید.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {notes.map((n) => (
              <div
                key={n.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-recessed/50 p-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-ink">{n.title}</span>
                    <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[10px] font-bold text-muted">
                      {noteTypeLabel(n.noteType)}
                    </span>
                    {n.hasPdf && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-gold/45 bg-surface px-2 py-0.5 text-[10px] font-bold text-brand">
                        <FileImage className="h-3 w-3" aria-hidden="true" />
                        PDF مصور
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted">درس: {n.courseTitle}</p>
                </div>

                <button
                  type="button"
                  disabled={deletingId === n.id}
                  onClick={() => void handleDelete(n.id)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-amber/50 bg-amber/10 px-3 text-xs font-bold text-ink hover:bg-amber/20 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {deletingId === n.id ? "در حال حذف..." : "حذف"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
