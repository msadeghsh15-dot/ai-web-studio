"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  CloudOff,
  FileText,
  HardDriveDownload,
  Lock,
  PenTool,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  loadOfflineNoteEncrypted,
  removeOfflineNoteEncrypted,
  saveOfflineNoteEncrypted,
} from "@/lib/offlineNotesVault";

export type ProtectedCourseNote = {
  id: string;
  note_type: "professor_note" | "student_handwritten" | "ai_summary";
  title: string;
  summary: string;
  page_count: number;
  content_markdown: string;
};

const NOTE_TABS = [
  {
    id: "professor_note" as const,
    label: "جزوه استاد",
    description: "جزوه رسمی و اسلایدهای ارائه‌شده توسط استاد درس",
    icon: FileText,
  },
  {
    id: "student_handwritten" as const,
    label: "جزوه دست‌نویس دانشجو",
    description: "جزوه تمیز و مرتب‌شده کلاسی با نکات تخته و مثال‌ها",
    icon: PenTool,
  },
  {
    id: "ai_summary" as const,
    label: "جزوه AI",
    description: "جمع‌بندی هوشمند ساختاریافته، نمودار مفهومی و نکات کلیدی",
    icon: Sparkles,
  },
];

export default function ProtectedNotesClient({
  userScope,
  watermarkLabel,
  notes,
}: {
  userScope: string;
  watermarkLabel: string;
  notes: ProtectedCourseNote[];
}) {
  const [activeType, setActiveType] = useState<ProtectedCourseNote["note_type"]>("professor_note");
  const [selectedNote, setSelectedNote] = useState<ProtectedCourseNote | null>(null);
  const [offlineSavedIds, setOfflineSavedIds] = useState<Set<string>>(new Set());
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);

  const filteredNotes = notes.filter((n) => n.note_type === activeType);
  const currentTabMeta = NOTE_TABS.find((t) => t.id === activeType)!;

  useEffect(() => {
    let cancelled = false;
    async function checkSaved() {
      const saved = new Set<string>();
      for (const note of notes) {
        try {
          const hit = await loadOfflineNoteEncrypted(userScope, note.id);
          if (hit) saved.add(note.id);
        } catch {
          // Ignore unavailable IndexedDB in private browsing
        }
      }
      if (!cancelled) setOfflineSavedIds(saved);
    }
    if (notes.length > 0 && typeof indexedDB !== "undefined") {
      void checkSaved();
    }
    return () => {
      cancelled = true;
    };
  }, [notes, userScope]);

  async function handleSaveOffline(note: ProtectedCourseNote) {
    setOfflineNotice(null);
    try {
      await saveOfflineNoteEncrypted(userScope, note.id, {
        title: note.title,
        summary: note.summary,
        contentMarkdown: note.content_markdown,
      });
      setOfflineSavedIds((prev) => new Set(prev).add(note.id));
      setOfflineNotice("این جزوه به‌صورت رمزنگاری‌شده فقط برای مطالعه آفلاین داخل سایت ذخیره شد.");
    } catch {
      setOfflineNotice("ذخیره‌سازی آفلاین در این مرورگر در دسترس نیست.");
    }
  }

  async function handleRemoveOffline(noteId: string) {
    setOfflineNotice(null);
    try {
      await removeOfflineNoteEncrypted(userScope, noteId);
      setOfflineSavedIds((prev) => {
        const next = new Set(prev);
        next.delete(noteId);
        return next;
      });
      setOfflineNotice("نسخه آفلاین این جزوه از حافظه داخلی سایت حذف شد.");
    } catch {
      setOfflineNotice("حذف نسخه آفلاین با خطا مواجه شد.");
    }
  }

  return (
    <div className="space-y-5">
      {/* 3 Note Types Tabs */}
      <div
        role="tablist"
        aria-label="انواع جزوه درس"
        className="grid grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {NOTE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeType === tab.id;
          const count = notes.filter((n) => n.note_type === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveType(tab.id);
                setSelectedNote(null);
              }}
              className={`flex min-h-[64px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-right transition-colors ${
                isActive
                  ? "border-gold/60 bg-surface text-brand shadow-sm"
                  : "border-line bg-recessed/70 text-ink hover:border-brand/35"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-sm font-extrabold">{tab.label}</p>
                  <p className="text-[11px] text-muted">
                    {count.toLocaleString("fa-IR")} جزوه
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Anti-Download & In-App Offline Policy Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-gold/40 bg-recessed px-4 py-3 text-xs leading-6 text-muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
        <p>
          جزوات صرفاً برای مطالعه امن داخل سایت هستند (بدون امکان دانلود فایل خام یا اشتراک‌گذاری). با دکمه «ذخیره آفلاین داخل سایت»، نسخه رمزنگاری‌شده فقط در حافظه خصوصی مرورگر شما برای مطالعه بدون اینترنت نگهداری می‌شود.
        </p>
      </div>

      {offlineNotice && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-brand/35 bg-surface px-4 py-3 text-xs font-bold text-brand"
        >
          {offlineNotice}
        </p>
      )}

      {/* Notes List or Protected Reader */}
      {selectedNote ? (
        <article
          onContextMenu={(e) => e.preventDefault()}
          onCopy={(e) => e.preventDefault()}
          className="no-print luxury-panel relative overflow-hidden rounded-[1.75rem] p-5 select-none sm:p-8"
        >
          {/* Subtle Dynamic Student Watermark Overlay */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex flex-wrap items-center justify-around gap-12 overflow-hidden opacity-[0.06]"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <span
                key={idx}
                className="-rotate-24 whitespace-nowrap text-sm font-extrabold text-ink"
              >
                {watermarkLabel} · دفتر مطالعه علوم پزشکی
              </span>
            ))}
          </div>

          <div className="relative z-10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-ink">{selectedNote.title}</h2>
                {selectedNote.page_count > 0 && (
                  <p className="mt-0.5 text-xs text-muted">
                    {selectedNote.page_count.toLocaleString("fa-IR")} صفحه · محافظت‌شده داخل سایت
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {offlineSavedIds.has(selectedNote.id) ? (
                  <button
                    type="button"
                    onClick={() => handleRemoveOffline(selectedNote.id)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-recessed px-3 text-xs font-bold text-ink"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    حذف نسخه آفلاین
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSaveOffline(selectedNote)}
                    className="btn-luxury-primary inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold"
                  >
                    <HardDriveDownload className="h-4 w-4" aria-hidden="true" />
                    ذخیره آفلاین داخل سایت
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedNote(null)}
                  className="inline-flex min-h-[44px] items-center rounded-xl border border-line bg-paper px-3.5 text-xs font-bold text-ink"
                >
                  بازگشت به لیست
                </button>
              </div>
            </div>

            <div className="whitespace-pre-wrap text-base leading-9 text-ink">
              {selectedNote.content_markdown || selectedNote.summary || "محتوای این جزوه در حال بارگذاری در کتابخانه امن است."}
            </div>
          </div>
        </article>
      ) : filteredNotes.length === 0 ? (
        <div className="luxury-panel flex flex-col items-center gap-3 rounded-[1.75rem] p-8 text-center">
          <Lock className="h-8 w-8 text-brand" aria-hidden="true" />
          <h2 className="text-base font-extrabold text-ink">
            هنوز «{currentTabMeta.label}» برای این درس ثبت نشده است
          </h2>
          <p className="max-w-md text-sm leading-7 text-muted">{currentTabMeta.description}.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filteredNotes.map((note) => {
            const isOffline = offlineSavedIds.has(note.id);
            return (
              <div
                key={note.id}
                className="luxury-card-soft flex flex-col justify-between gap-4 rounded-3xl p-5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-extrabold text-ink">{note.title}</h3>
                    {isOffline && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-progress/15 px-2.5 py-0.5 text-[11px] font-bold text-progress">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        آفلاین آماده
                      </span>
                    )}
                  </div>
                  {note.summary && <p className="text-xs leading-6 text-muted">{note.summary}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedNote(note)}
                    className="btn-luxury-primary inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl px-4 text-xs font-bold"
                  >
                    مطالعه امن داخل سایت
                  </button>
                  {!isOffline ? (
                    <button
                      type="button"
                      onClick={() => handleSaveOffline(note)}
                      aria-label="ذخیره آفلاین داخل سایت"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-recessed text-ink hover:border-brand/40"
                    >
                      <HardDriveDownload className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRemoveOffline(note.id)}
                      aria-label="حذف نسخه آفلاین"
                      className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-recessed text-muted hover:text-ink"
                    >
                      <CloudOff className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
