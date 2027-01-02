"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BookOpen,
  Building2,
  Check,
  Eye,
  EyeOff,
  FileImage,
  FileText,
  Flame,
  Layers,
  Loader2,
  Megaphone,
  Pencil,
  PlusCircle,
  RefreshCw,
  Save,
  Trash2,
  Type,
  X,
} from "@/components/AppIcon";
import NotesUploadPanel from "@/components/NotesUploadPanel";

type MajorRow = { id: string; title: string; slug: string; status: string; sort_order: number };
type SemesterRow = { id: string; major_id: string; term_number: number; title: string; status: string };
type CourseRow = {
  id: string;
  semester_id: string;
  title: string;
  slug: string;
  instructor_name: string | null;
  status: string;
  sort_order: number;
};
type ChapterRow = { id: string; course_id: string; title: string; status: string };
type NoteRow = {
  id: string;
  course_id: string;
  note_type: "professor_note" | "student_handwritten" | "ai_summary";
  title: string;
  storage_path: string | null;
  status: string;
};
type StudySectionRow = { id: string; course_id: string; title: string; status: string };
type ExamNightRow = { id: string; course_id: string; kind: string; content_md: string; status: string };
type AnnouncementRow = {
  id: string;
  title: string;
  body: string;
  variant: "info" | "warning" | "success";
  is_active: boolean;
  created_at: string;
};

type SiteTab = "catalog" | "content" | "announcements" | "texts";

function noteTypeLabel(t: NoteRow["note_type"]): string {
  if (t === "professor_note") return "جزوه استاد";
  if (t === "student_handwritten") return "دست‌نویس دانشجو";
  return "جزوه AI";
}

export default function AdminSiteClient() {
  const [tab, setTab] = useState<SiteTab>("catalog");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  const [majors, setMajors] = useState<MajorRow[]>([]);
  const [semesters, setSemesters] = useState<SemesterRow[]>([]);
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [chapters, setChapters] = useState<ChapterRow[]>([]);
  const [notes, setNotes] = useState<NoteRow[]>([]);
  const [studySections, setStudySections] = useState<StudySectionRow[]>([]);
  const [examNightItems, setExamNightItems] = useState<ExamNightRow[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({
    site_name: "دفتر مطالعه",
    university_name: "دانشگاه علوم پزشکی قم",
    hero_title: "",
    hero_subtitle: "",
    footer_notice: "",
  });

  // Create forms state
  const [newMajorTitle, setNewMajorTitle] = useState("");
  const [newSemMajorId, setNewSemMajorId] = useState("");
  const [newSemNumber, setNewSemNumber] = useState(1);
  const [newSemTitle, setNewSemTitle] = useState("");
  const [newCourseSemId, setNewCourseSemId] = useState("");
  const [newCourseTitle, setNewCourseTitle] = useState("");
  const [newCourseInstructor, setNewCourseInstructor] = useState("");
  const [newChapterCourseId, setNewChapterCourseId] = useState("");
  const [newChapterTitle, setNewChapterTitle] = useState("");

  // Inline edit state for courses
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editCourseTitle, setEditCourseTitle] = useState("");
  const [editCourseInstructor, setEditCourseInstructor] = useState("");

  // Exam night quick add
  const [examCourseId, setExamCourseId] = useState("");
  const [examKind, setExamKind] = useState("summary");
  const [examContent, setExamContent] = useState("");

  // Announcement create form
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annVariant, setAnnVariant] = useState<"info" | "warning" | "success">("info");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/site", { cache: "no-store", credentials: "same-origin" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در بارگذاری اطلاعات سایت.");

      setMajors(data.majors ?? []);
      setSemesters(data.semesters ?? []);
      setCourses(data.courses ?? []);
      setChapters(data.chapters ?? []);
      setNotes(data.notes ?? []);
      setStudySections(data.studySections ?? []);
      setExamNightItems(data.examNightItems ?? []);
      setAnnouncements(data.announcements ?? []);
      if (data.settings) {
        setSettings((prev) => ({ ...prev, ...data.settings }));
      }
      if (data.majors?.length && !newSemMajorId) setNewSemMajorId(data.majors[0].id);
      if (data.semesters?.length && !newCourseSemId) setNewCourseSemId(data.semesters[0].id);
      if (data.courses?.length && !newChapterCourseId) setNewChapterCourseId(data.courses[0].id);
      if (data.courses?.length && !examCourseId) setExamCourseId(data.courses[0].id);
    } catch (err) {
      setNotice({
        kind: "err",
        text: err instanceof Error ? err.message : "خطا در دریافت داده‌ها.",
      });
    } finally {
      setLoading(false);
    }
  }, [newSemMajorId, newCourseSemId, newChapterCourseId, examCourseId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function mutate(key: string, payload: Record<string, unknown>, okText: string) {
    setBusy(key);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/site", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "عملیات با خطا مواجه شد.");
      setNotice({ kind: "ok", text: okText });
      await loadAll();
    } catch (err) {
      setNotice({ kind: "err", text: err instanceof Error ? err.message : "خطای غیرمنتظره." });
    } finally {
      setBusy(null);
    }
  }

  async function deleteNote(noteId: string) {
    setBusy(`del-note-${noteId}`);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/notes/${noteId}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (!res.ok) throw new Error("خطا در حذف جزوه.");
      setNotice({ kind: "ok", text: "جزوه و فایل PDF آن با موفقیت حذف شد." });
      await loadAll();
    } catch (err) {
      setNotice({ kind: "err", text: err instanceof Error ? err.message : "خطا در حذف جزوه." });
    } finally {
      setBusy(null);
    }
  }

  const majorMap = new Map(majors.map((m) => [m.id, m]));
  const semMap = new Map(semesters.map((s) => [s.id, s]));
  const courseMap = new Map(courses.map((c) => [c.id, c]));

  const uploadCourses = courses.map((c) => ({
    id: c.id,
    title: c.title,
    instructor_name: c.instructor_name ?? undefined,
  }));

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="luxury-card-soft rounded-2xl p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-bold">رشته‌ها</span>
            <Building2 className="h-4 w-4 text-brand" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">
            {majors.length.toLocaleString("fa-IR")}
          </p>
        </div>
        <div className="luxury-card-soft rounded-2xl p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-bold">ترم‌ها</span>
            <Layers className="h-4 w-4 text-brand" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">
            {semesters.length.toLocaleString("fa-IR")}
          </p>
        </div>
        <div className="luxury-card-soft rounded-2xl p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-bold">دروس</span>
            <BookOpen className="h-4 w-4 text-brand" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">
            {courses.length.toLocaleString("fa-IR")}
          </p>
        </div>
        <div className="luxury-card-soft rounded-2xl p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-bold">جزوات / اعلان فعال</span>
            <FileText className="h-4 w-4 text-brand" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">
            {notes.length.toLocaleString("fa-IR")} /{" "}
            {announcements.filter((a) => a.is_active).length.toLocaleString("fa-IR")}
          </p>
        </div>
      </div>

      {/* 4 Management Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-recessed p-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "catalog" as const, label: "رشته، ترم، درس و فصل", icon: Layers },
            { id: "content" as const, label: "جزوات PDF و بخش‌های درس", icon: FileText },
            { id: "announcements" as const, label: "اعلان همگانی", icon: Megaphone },
            { id: "texts" as const, label: "متن‌های سایت", icon: Type },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold transition-colors ${
                  active
                    ? "bg-[#0E3B2E] text-[#FFFDF7] shadow-sm dark:bg-[#7FC8A9] dark:text-[#0C120F]"
                    : "text-muted hover:bg-surface hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          aria-label="بروزرسانی"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-ink"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
        </button>
      </div>

      {notice && (
        <p
          role="status"
          className={`rounded-2xl border px-4 py-3 text-xs font-bold ${
            notice.kind === "ok"
              ? "border-brand/45 bg-surface text-brand"
              : "border-amber/50 bg-paper text-ink"
          }`}
        >
          {notice.text}
        </p>
      )}

      {loading ? (
        <div className="flex min-h-[220px] items-center justify-center rounded-3xl border border-line bg-surface">
          <Loader2 className="h-6 w-6 animate-spin text-brand" aria-hidden="true" />
        </div>
      ) : (
        <>
          {/* TAB 1: FULL CATALOG CRUD (MAJORS / TERMS / COURSES / CHAPTERS) */}
          {tab === "catalog" && (
            <div className="space-y-5">
              {/* Quick Add Grid */}
              <div className="grid gap-4 lg:grid-cols-2">
                {/* Add Major */}
                <section className="glass-surface rounded-3xl p-5">
                  <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
                    <PlusCircle className="h-4 w-4 text-brand" aria-hidden="true" />
                    افزودن رشته جدید
                  </h2>
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      value={newMajorTitle}
                      onChange={(e) => setNewMajorTitle(e.target.value)}
                      placeholder="مثلاً: پرستاری، پزشکی، اتاق عمل..."
                      className="min-h-[42px] flex-1 rounded-xl border border-line bg-paper px-3 text-xs text-ink"
                    />
                    <button
                      type="button"
                      disabled={!newMajorTitle.trim() || busy === "add-major"}
                      onClick={() => {
                        void mutate(
                          "add-major",
                          { action: "create_major", title: newMajorTitle },
                          "رشته جدید اضافه و منتشر شد."
                        );
                        setNewMajorTitle("");
                      }}
                      className="btn-luxury-primary min-h-[42px] rounded-xl px-4 text-xs font-extrabold disabled:opacity-50"
                    >
                      افزودن
                    </button>
                  </div>
                </section>

                {/* Add Semester */}
                <section className="glass-surface rounded-3xl p-5">
                  <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
                    <PlusCircle className="h-4 w-4 text-brand" aria-hidden="true" />
                    افزودن ترم جدید به رشته
                  </h2>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <select
                      value={newSemMajorId}
                      onChange={(e) => setNewSemMajorId(e.target.value)}
                      className="col-span-2 min-h-[42px] rounded-xl border border-line bg-paper px-2.5 text-xs font-bold text-ink"
                    >
                      {majors.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={14}
                      value={newSemNumber}
                      onChange={(e) => setNewSemNumber(Number(e.target.value))}
                      placeholder="شماره ترم"
                      className="min-h-[42px] rounded-xl border border-line bg-paper px-2.5 text-xs text-ink"
                    />
                    <input
                      type="text"
                      value={newSemTitle}
                      onChange={(e) => setNewSemTitle(e.target.value)}
                      placeholder="عنوان ترم (مثلاً: ترم چهارم)"
                      className="col-span-2 min-h-[42px] rounded-xl border border-line bg-paper px-3 text-xs text-ink"
                    />
                    <button
                      type="button"
                      disabled={!newSemMajorId || busy === "add-sem"}
                      onClick={() => {
                        void mutate(
                          "add-sem",
                          {
                            action: "create_semester",
                            majorId: newSemMajorId,
                            termNumber: newSemNumber,
                            title: newSemTitle || `ترم ${newSemNumber}`,
                          },
                          "ترم جدید با موفقیت ثبت شد."
                        );
                        setNewSemTitle("");
                      }}
                      className="btn-luxury-primary min-h-[42px] rounded-xl px-4 text-xs font-extrabold disabled:opacity-50"
                    >
                      افزودن ترم
                    </button>
                  </div>
                </section>

                {/* Add Course */}
                <section className="glass-surface rounded-3xl p-5">
                  <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
                    <PlusCircle className="h-4 w-4 text-brand" aria-hidden="true" />
                    افزودن درس جدید به ترم
                  </h2>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <select
                      value={newCourseSemId}
                      onChange={(e) => setNewCourseSemId(e.target.value)}
                      className="min-h-[42px] rounded-xl border border-line bg-paper px-2.5 text-xs font-bold text-ink sm:col-span-2"
                    >
                      {semesters.map((s) => (
                        <option key={s.id} value={s.id}>
                          {majorMap.get(s.major_id)?.title ?? "رشته"} ← {s.title}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={newCourseTitle}
                      onChange={(e) => setNewCourseTitle(e.target.value)}
                      placeholder="نام درس (مثلاً: ایمنی برق)"
                      className="min-h-[42px] rounded-xl border border-line bg-paper px-3 text-xs text-ink"
                    />
                    <input
                      type="text"
                      value={newCourseInstructor}
                      onChange={(e) => setNewCourseInstructor(e.target.value)}
                      placeholder="نام استاد (مثلاً: استاد رضایی)"
                      className="min-h-[42px] rounded-xl border border-line bg-paper px-3 text-xs text-ink"
                    />
                    <button
                      type="button"
                      disabled={!newCourseSemId || !newCourseTitle.trim() || busy === "add-course"}
                      onClick={() => {
                        void mutate(
                          "add-course",
                          {
                            action: "create_course",
                            semesterId: newCourseSemId,
                            title: newCourseTitle,
                            instructorName: newCourseInstructor,
                          },
                          "درس جدید با موفقیت اضافه و منتشر شد."
                        );
                        setNewCourseTitle("");
                        setNewCourseInstructor("");
                      }}
                      className="btn-luxury-primary min-h-[42px] rounded-xl px-4 text-xs font-extrabold disabled:opacity-50 sm:col-span-2"
                    >
                      افزودن درس
                    </button>
                  </div>
                </section>

                {/* Add Chapter */}
                <section className="glass-surface rounded-3xl p-5">
                  <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
                    <PlusCircle className="h-4 w-4 text-brand" aria-hidden="true" />
                    افزودن فصل به درس
                  </h2>
                  <div className="mt-3 space-y-2">
                    <select
                      value={newChapterCourseId}
                      onChange={(e) => setNewChapterCourseId(e.target.value)}
                      className="min-h-[42px] w-full rounded-xl border border-line bg-paper px-2.5 text-xs font-bold text-ink"
                    >
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title} {c.instructor_name ? `— ${c.instructor_name}` : ""}
                        </option>
                      ))}
                    </select>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newChapterTitle}
                        onChange={(e) => setNewChapterTitle(e.target.value)}
                        placeholder="عنوان فصل (مثلاً: فصل اول — مفاهیم پایه)"
                        className="min-h-[42px] flex-1 rounded-xl border border-line bg-paper px-3 text-xs text-ink"
                      />
                      <button
                        type="button"
                        disabled={!newChapterCourseId || !newChapterTitle.trim() || busy === "add-ch"}
                        onClick={() => {
                          void mutate(
                            "add-ch",
                            {
                              action: "create_chapter",
                              courseId: newChapterCourseId,
                              title: newChapterTitle,
                            },
                            "فصل جدید به درس اضافه شد."
                          );
                          setNewChapterTitle("");
                        }}
                        className="btn-luxury-primary min-h-[42px] rounded-xl px-4 text-xs font-extrabold disabled:opacity-50"
                      >
                        افزودن
                      </button>
                    </div>
                  </div>
                </section>
              </div>

              {/* Existing Courses List with Inline Edit & Delete */}
              <section className="glass-surface rounded-3xl p-5">
                <h2 className="text-sm font-extrabold text-ink">
                  مدیریت دروس موجود ({courses.length.toLocaleString("fa-IR")} درس)
                </h2>
                <div className="mt-3 space-y-2">
                  {courses.map((c) => {
                    const sem = semMap.get(c.semester_id);
                    const maj = sem ? majorMap.get(sem.major_id) : undefined;
                    const isEditing = editingCourseId === c.id;
                    return (
                      <div
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-recessed/50 p-3 text-xs"
                      >
                        {isEditing ? (
                          <div className="flex flex-1 flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={editCourseTitle}
                              onChange={(e) => setEditCourseTitle(e.target.value)}
                              className="min-h-[38px] flex-1 rounded-xl border border-line bg-paper px-2.5 text-xs text-ink"
                            />
                            <input
                              type="text"
                              value={editCourseInstructor}
                              onChange={(e) => setEditCourseInstructor(e.target.value)}
                              placeholder="نام استاد"
                              className="min-h-[38px] flex-1 rounded-xl border border-line bg-paper px-2.5 text-xs text-ink"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                void mutate(
                                  `upd-c-${c.id}`,
                                  {
                                    action: "update_course",
                                    id: c.id,
                                    title: editCourseTitle,
                                    instructorName: editCourseInstructor,
                                    status: c.status,
                                  },
                                  "مشخصات درس به‌روزرسانی شد."
                                );
                                setEditingCourseId(null);
                              }}
                              className="btn-luxury-primary inline-flex h-9 items-center gap-1 rounded-xl px-3 text-xs font-bold"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              ذخیره
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCourseId(null)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-paper text-muted"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div>
                              <p className="font-extrabold text-ink">
                                {c.title}{" "}
                                {c.instructor_name && (
                                  <span className="font-bold text-brand">· {c.instructor_name}</span>
                                )}
                              </p>
                              <p className="text-[11px] text-muted">
                                {maj?.title ?? "—"} ← {sem?.title ?? "—"}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCourseId(c.id);
                                  setEditCourseTitle(c.title);
                                  setEditCourseInstructor(c.instructor_name ?? "");
                                }}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-line bg-paper px-3 text-[11px] font-bold text-ink hover:border-brand/45"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                ویرایش
                              </button>
                              <button
                                type="button"
                                disabled={busy === `del-c-${c.id}`}
                                onClick={() =>
                                  void mutate(
                                    `del-c-${c.id}`,
                                    { action: "delete_course", id: c.id },
                                    "درس با موفقیت حذف شد."
                                  )
                                }
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-amber/50 bg-amber/10 px-3 text-[11px] font-bold text-ink"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                حذف
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Existing Majors List with Delete */}
              <section className="glass-surface rounded-3xl p-5">
                <h2 className="text-sm font-extrabold text-ink">
                  رشته‌ها ({majors.length.toLocaleString("fa-IR")}) و فصل‌ها (
                  {chapters.length.toLocaleString("fa-IR")})
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {majors.map((m) => (
                    <span
                      key={m.id}
                      className="inline-flex items-center gap-2 rounded-xl border border-line bg-recessed/60 px-3 py-1.5 text-xs font-bold text-ink"
                    >
                      {m.title}
                      <button
                        type="button"
                        aria-label={`حذف رشته ${m.title}`}
                        onClick={() =>
                          void mutate(
                            `del-m-${m.id}`,
                            { action: "delete_major", id: m.id },
                            `رشته «${m.title}» حذف شد.`
                          )
                        }
                        className="text-muted hover:text-amber"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: PDF NOTES UPLOAD + EXAM NIGHT & STUDY SECTIONS */}
          {tab === "content" && (
            <div className="space-y-5">
              <NotesUploadPanel courses={uploadCourses} />

              {/* Existing Notes */}
              <section className="glass-surface rounded-3xl p-5">
                <h2 className="text-sm font-extrabold text-ink">
                  جزوات ثبت‌شده ({notes.length.toLocaleString("fa-IR")})
                </h2>
                {notes.length === 0 ? (
                  <p className="mt-2 text-xs text-muted">هنوز جزوه‌ای آپلود نشده است.</p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {notes.map((n) => (
                      <div
                        key={n.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-recessed/50 p-3 text-xs"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold text-ink">{n.title}</span>
                            <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[10px] font-bold text-muted">
                              {noteTypeLabel(n.note_type)}
                            </span>
                            {n.storage_path && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-gold/45 bg-surface px-2 py-0.5 text-[10px] font-bold text-brand">
                                <FileImage className="h-3 w-3" aria-hidden="true" />
                                PDF مصور
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] text-muted">
                            درس: {courseMap.get(n.course_id)?.title ?? "—"}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={busy === `del-note-${n.id}`}
                          onClick={() => void deleteNote(n.id)}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-amber/50 bg-amber/10 px-3 text-[11px] font-bold text-ink"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          حذف
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Quick Add & Manage Exam Night Items */}
              <section className="glass-surface rounded-3xl p-5">
                <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
                  <Flame className="h-4 w-4 text-brand" aria-hidden="true" />
                  مدیریت بخش شب امتحان ({examNightItems.length.toLocaleString("fa-IR")}) و بخش‌های مطالعه (
                  {studySections.length.toLocaleString("fa-IR")})
                </h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <select
                    value={examCourseId}
                    onChange={(e) => setExamCourseId(e.target.value)}
                    className="min-h-[42px] rounded-xl border border-line bg-paper px-2.5 text-xs font-bold text-ink sm:col-span-2"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                  <select
                    value={examKind}
                    onChange={(e) => setExamKind(e.target.value)}
                    className="min-h-[42px] rounded-xl border border-line bg-paper px-2.5 text-xs font-bold text-ink"
                  >
                    <option value="summary">نکته کلیدی</option>
                    <option value="formula">فرمول</option>
                    <option value="trap">تله امتحانی</option>
                  </select>
                  <textarea
                    rows={2}
                    value={examContent}
                    onChange={(e) => setExamContent(e.target.value)}
                    placeholder="متن نکته یا فرمول شب امتحان..."
                    className="rounded-xl border border-line bg-paper p-3 text-xs text-ink sm:col-span-3"
                  />
                  <button
                    type="button"
                    disabled={!examCourseId || !examContent.trim() || busy === "add-exam"}
                    onClick={() => {
                      void mutate(
                        "add-exam",
                        {
                          action: "create_exam_night_item",
                          courseId: examCourseId,
                          kind: examKind,
                          contentMd: examContent,
                        },
                        "نکته شب امتحان منتشر شد."
                      );
                      setExamContent("");
                    }}
                    className="btn-luxury-primary min-h-[42px] rounded-xl px-4 text-xs font-extrabold sm:w-fit"
                  >
                    افزودن به شب امتحان
                  </button>
                </div>

                {examNightItems.length > 0 && (
                  <div className="mt-4 space-y-2 border-t border-line pt-3">
                    {examNightItems.slice(0, 15).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-line bg-recessed/50 p-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-brand">
                            {courseMap.get(item.course_id)?.title ?? "درس"}:{" "}
                          </span>
                          <span className="text-ink">{item.content_md.slice(0, 110)}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void mutate(
                              `del-ex-${item.id}`,
                              { action: "delete_exam_night_item", id: item.id },
                              "مورد شب امتحان حذف شد."
                            )
                          }
                          className="shrink-0 text-muted hover:text-amber"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 3: GLOBAL ANNOUNCEMENTS */}
          {tab === "announcements" && (
            <div className="space-y-5">
              <section className="glass-surface rounded-3xl p-5">
                <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
                  <Megaphone className="h-4 w-4 text-brand" aria-hidden="true" />
                  انتشار اعلان همگانی جدید (نمایش در بالای تمام صفحات سایت)
                </h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    value={annTitle}
                    onChange={(e) => setAnnTitle(e.target.value)}
                    placeholder="عنوان کوتاه اعلان (مثلاً: آپلود جزوات جدید مدیریت)"
                    className="min-h-[44px] rounded-xl border border-line bg-paper px-3 text-xs text-ink sm:col-span-2"
                  />
                  <select
                    value={annVariant}
                    onChange={(e) =>
                      setAnnVariant(e.target.value as "info" | "warning" | "success")
                    }
                    className="min-h-[44px] rounded-xl border border-line bg-paper px-3 text-xs font-bold text-ink"
                  >
                    <option value="info">اطلاع‌رسانی عادی</option>
                    <option value="success">خبر خوب / انتشار جدید</option>
                    <option value="warning">هشدار / اطلاعیه مهم</option>
                  </select>
                  <textarea
                    rows={2}
                    value={annBody}
                    onChange={(e) => setAnnBody(e.target.value)}
                    placeholder="متن تکمیلی اعلان (اختیاری)..."
                    className="rounded-xl border border-line bg-paper p-3 text-xs text-ink sm:col-span-3"
                  />
                  <button
                    type="button"
                    disabled={!annTitle.trim() || busy === "add-ann"}
                    onClick={() => {
                      void mutate(
                        "add-ann",
                        {
                          action: "create_announcement",
                          title: annTitle,
                          body: annBody,
                          variant: annVariant,
                        },
                        "اعلان همگانی روی کل سایت منتشر شد."
                      );
                      setAnnTitle("");
                      setAnnBody("");
                    }}
                    className="btn-luxury-primary min-h-[44px] rounded-xl px-5 text-xs font-extrabold sm:w-fit"
                  >
                    انتشار اعلان همگانی
                  </button>
                </div>
              </section>

              <section className="glass-surface rounded-3xl p-5">
                <h2 className="text-sm font-extrabold text-ink">
                  اعلان‌های ثبت‌شده ({announcements.length.toLocaleString("fa-IR")})
                </h2>
                {announcements.length === 0 ? (
                  <p className="mt-2 text-xs text-muted">هنوز اعلان همگانی ثبت نشده است.</p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {announcements.map((a) => (
                      <div
                        key={a.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-recessed/50 p-3.5 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-ink">{a.title}</span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                a.is_active
                                  ? "bg-progress/15 text-progress"
                                  : "bg-line text-muted"
                              }`}
                            >
                              {a.is_active ? "فعال روی سایت" : "مخفی"}
                            </span>
                          </div>
                          {a.body && <p className="mt-1 text-muted">{a.body}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void mutate(
                                `tog-ann-${a.id}`,
                                {
                                  action: "toggle_announcement",
                                  id: a.id,
                                  isActive: !a.is_active,
                                },
                                a.is_active ? "اعلان مخفی شد." : "اعلان دوباره روی سایت فعال شد."
                              )
                            }
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-line bg-paper px-3 text-[11px] font-bold text-ink"
                          >
                            {a.is_active ? (
                              <>
                                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                                مخفی کن
                              </>
                            ) : (
                              <>
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                فعال کن
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void mutate(
                                `del-ann-${a.id}`,
                                { action: "delete_announcement", id: a.id },
                                "اعلان حذف شد."
                              )
                            }
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-amber/50 bg-amber/10 px-3 text-[11px] font-bold text-ink"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            حذف
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 4: EDITABLE SITE TEXTS */}
          {tab === "texts" && (
            <section className="glass-surface rounded-3xl p-5 sm:p-6">
              <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-ink">
                <Type className="h-4 w-4 text-brand" aria-hidden="true" />
                ویرایش متن‌های اصلی سایت
              </h2>
              <p className="mt-1 text-xs text-muted">
                تغییرات ذخیره شده بلافاصله در دیتابیس سایت ثبت می‌شوند و در سراسر سایت اعمال می‌گردند.
              </p>

              <div className="mt-4 space-y-3 text-xs">
                {[
                  { key: "site_name", label: "نام برند / عنوان سایت" },
                  { key: "university_name", label: "نام دانشگاه" },
                  { key: "hero_title", label: "تیتر اصلی صفحه خانه" },
                  { key: "hero_subtitle", label: "متن توضیحی صفحه خانه" },
                  { key: "footer_notice", label: "متن نوار پایین (فوتر) سایت" },
                ].map((field) => (
                  <label key={field.key} className="block space-y-1 font-bold text-ink">
                    <span>{field.label}</span>
                    <input
                      type="text"
                      value={settings[field.key] ?? ""}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, [field.key]: e.target.value }))
                      }
                      className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3.5 text-sm font-normal text-ink"
                    />
                  </label>
                ))}

                <button
                  type="button"
                  disabled={busy === "save-settings"}
                  onClick={() =>
                    void mutate(
                      "save-settings",
                      { action: "save_site_settings", settings },
                      "تمام متن‌های سایت با موفقیت ذخیره و به‌روزرسانی شدند."
                    )
                  }
                  className="btn-luxury-primary mt-2 inline-flex min-h-[46px] items-center gap-2 rounded-2xl px-6 text-sm font-extrabold disabled:opacity-50"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  {busy === "save-settings" ? "در حال ذخیره..." : "ذخیره تغییرات متن‌های سایت"}
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
