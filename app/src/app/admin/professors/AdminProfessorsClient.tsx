"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import ProfessorInviteCodesPanel from "@/components/ProfessorInviteCodesPanel";
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileEdit,
  GraduationCap,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  XCircle,
} from "@/components/AppIcon";

type CourseHierarchy = {
  id: string;
  title: string;
  instructorName: string;
  semesterTitle: string;
  majorTitle: string;
};

type ProfessorCourseItem = {
  assignmentId: string;
  courseId: string;
  courseTitle: string;
  semesterTitle: string;
  majorTitle: string;
  approvalStatus: "pending" | "approved" | "rejected";
  createdAt: string;
};

type ContentActionLog = {
  id: string;
  actorName?: string;
  actorRole?: string;
  actionType: "insert" | "update" | "delete";
  targetTable: string;
  courseTitle: string;
  targetTitle: string;
  createdAt: string;
};

type ProfessorRecord = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
  lastSignInAt: string | null;
  courses: ProfessorCourseItem[];
  actions: ContentActionLog[];
  activity: {
    totalMinutes: number;
    activeDays: number;
    lastSeenAt: string | null;
  };
  security: {
    activeDevice: string | null;
    displacedCount: number;
    deleteCount: number;
    riskLevel: "safe" | "watch" | "alert";
  };
};

function formatDateFa(iso: string | null): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatDurationFa(totalMinutes: number): string {
  if (totalMinutes <= 0) return "۰ دقیقه";
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m.toLocaleString("fa-IR")} دقیقه`;
  if (m === 0) return `${h.toLocaleString("fa-IR")} ساعت`;
  return `${h.toLocaleString("fa-IR")} ساعت و ${m.toLocaleString("fa-IR")} دقیقه`;
}

function tableLabelFa(t: string): string {
  if (t === "course_notes") return "جزوه";
  if (t === "study_sections") return "بخش مطالعه";
  if (t === "question_prompts") return "سؤال";
  if (t === "flashcards") return "فلش‌کارت";
  if (t === "exam_night_items") return "نکته شب امتحان";
  return t;
}

function actionLabelFa(a: "insert" | "update" | "delete"): string {
  if (a === "insert") return "افزودن";
  if (a === "update") return "ویرایش";
  return "حذف";
}

export default function AdminProfessorsClient() {
  const [professors, setProfessors] = useState<ProfessorRecord[]>([]);
  const [courses, setCourses] = useState<CourseHierarchy[]>([]);
  const [recentGlobalActions, setRecentGlobalActions] = useState<ContentActionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [assignCourseId, setAssignCourseId] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/professors", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "خطا در دریافت اطلاعات اساتید.");
      setProfessors(data.professors ?? []);
      setCourses(data.courses ?? []);
      setRecentGlobalActions(data.recentGlobalActions ?? []);
      if (data.courses?.length && !assignCourseId) {
        setAssignCourseId(data.courses[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در بارگذاری.");
    } finally {
      setLoading(false);
    }
  }, [assignCourseId]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  async function runAction(key: string, payload: Record<string, unknown>, okMsg: string) {
    setBusyKey(key);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/professors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "عملیات با خطا مواجه شد.");
      setNotice(okMsg);
      await fetchData();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "خطا در اجرا.");
    } finally {
      setBusyKey(null);
    }
  }

  const filteredProfs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return professors;
    return professors.filter(
      (p) =>
        p.fullName.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.courses.some(
          (c) =>
            c.courseTitle.toLowerCase().includes(q) ||
            c.majorTitle.toLowerCase().includes(q) ||
            c.semesterTitle.toLowerCase().includes(q)
        )
    );
  }, [professors, query]);

  return (
    <div className="space-y-5">
      {/* Search Toolbar */}
      <div className="glass-surface flex flex-col gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو با نام استاد، ایمیل، شماره، رشته، ترم یا نام درس..."
            className="min-h-[44px] w-full rounded-xl border border-line bg-paper pl-3 pr-10 text-sm text-ink"
          />
        </div>
        <button
          type="button"
          onClick={() => void fetchData()}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-line bg-recessed px-4 text-xs font-bold text-ink hover:border-brand/45"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          بروزرسانی گزارش
        </button>
      </div>

      {notice && (
        <p
          role="status"
          className="rounded-2xl border border-brand/40 bg-surface px-4 py-3 text-xs font-bold text-brand"
        >
          {notice}
        </p>
      )}
      {error && (
        <div role="alert" className="rounded-2xl border border-amber/50 bg-paper px-4 py-3 text-xs font-bold text-ink">
          {error}
        </div>
      )}

      {/* One-Time Professor Invite Codes (Cascading Glass Section) */}
      <ProfessorInviteCodesPanel />

      {/* Professors Directory */}
      {loading ? (
        <div className="flex min-h-[200px] items-center justify-center rounded-3xl border border-line bg-surface">
          <Loader2 className="h-6 w-6 animate-spin text-brand" aria-hidden="true" />
        </div>
      ) : filteredProfs.length === 0 ? (
        <div className="glass-surface rounded-3xl p-8 text-center">
          <GraduationCap className="mx-auto h-8 w-8 text-brand" aria-hidden="true" />
          <p className="mt-2 text-sm font-extrabold text-ink">هنوز حساب استادی ثبت نشده است</p>
          <p className="mt-1 text-xs text-muted">
            هر استادی که ثبت‌نام کند، اطلاعات کامل، رشته/ترم/دروس، مدت فعالیت و تمام اقداماتش اینجا نمایش داده می‌شود.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProfs.map((prof) => {
            const isOpen = expandedId === prof.id;
            const pendingCount = prof.courses.filter((c) => c.approvalStatus === "pending").length;
            return (
              <article key={prof.id} className="glass-surface overflow-hidden rounded-3xl">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : prof.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-right hover:bg-recessed/40 sm:p-5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-extrabold text-ink">{prof.fullName}</h2>
                      {pendingCount > 0 && (
                        <span className="rounded-full bg-amber/20 px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
                          {pendingCount.toLocaleString("fa-IR")} درس در انتظار تأیید
                        </span>
                      )}
                      {prof.security.riskLevel !== "safe" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber/20 px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
                          <AlertTriangle className="h-3 w-3 text-amber" aria-hidden="true" />
                          نیازمند بررسی ({prof.security.deleteCount.toLocaleString("fa-IR")} حذف)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-progress/15 px-2.5 py-0.5 text-[11px] font-bold text-progress">
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                          عادی
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                      <span dir="ltr" className="inline-flex items-center gap-1 font-mono">
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        {prof.email}
                      </span>
                      <span dir="ltr" className="inline-flex items-center gap-1 font-mono">
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        {prof.phone || "ثبت نشده"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-left text-xs">
                      <p className="font-extrabold text-brand">
                        {prof.courses.length.toLocaleString("fa-IR")} درس ·{" "}
                        {prof.actions.length.toLocaleString("fa-IR")} اقدام
                      </p>
                      <p className="text-[11px] text-muted">
                        فعالیت: {formatDurationFa(prof.activity.totalMinutes)}
                      </p>
                    </div>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-recessed text-ink">
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                </button>

                {isOpen && (
                  <div className="space-y-4 border-t border-line bg-recessed/35 p-4 sm:p-6">
                    {/* Activity & Security */}
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="rounded-2xl border border-line bg-surface p-4 text-xs">
                        <h3 className="flex items-center gap-1.5 font-extrabold text-brand">
                          <Activity className="h-4 w-4" aria-hidden="true" />
                          مدت فعالیت استاد
                        </h3>
                        <div className="mt-2.5 grid grid-cols-2 gap-2">
                          <div className="rounded-xl bg-recessed/70 p-2.5">
                            <p className="text-[11px] text-muted">مجموع زمان فعالیت</p>
                            <p className="mt-0.5 font-extrabold text-ink">
                              {formatDurationFa(prof.activity.totalMinutes)}
                            </p>
                          </div>
                          <div className="rounded-xl bg-recessed/70 p-2.5">
                            <p className="text-[11px] text-muted">روزهای فعال / آخرین ورود</p>
                            <p className="mt-0.5 font-bold text-ink">
                              {prof.activity.activeDays.toLocaleString("fa-IR")} روز ·{" "}
                              {formatDateFa(prof.activity.lastSeenAt)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-line bg-surface p-4 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="flex items-center gap-1.5 font-extrabold text-brand">
                            <Smartphone className="h-4 w-4" aria-hidden="true" />
                            نظارت امنیتی حساب استاد
                          </h3>
                          <button
                            type="button"
                            disabled={busyKey === `kick-${prof.id}`}
                            onClick={() =>
                              void runAction(
                                `kick-${prof.id}`,
                                { action: "force_logout", targetUserId: prof.id },
                                "نشست فعال استاد فوراً قطع شد."
                              )
                            }
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-amber/60 bg-amber/15 px-3 text-[11px] font-extrabold text-ink"
                          >
                            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                            قطع فوری نشست
                          </button>
                        </div>
                        <p className="mt-2 text-muted">
                          دستگاه فعال:{" "}
                          <span dir="ltr" className="font-mono text-[11px] text-ink">
                            {prof.security.activeDevice || "ندارد"}
                          </span>
                        </p>
                        <p className="mt-1 text-muted">
                          جابه‌جایی دستگاه:{" "}
                          <strong className="text-ink">
                            {prof.security.displacedCount.toLocaleString("fa-IR")}
                          </strong>{" "}
                          · تعداد حذف محتوا:{" "}
                          <strong className="text-ink">
                            {prof.security.deleteCount.toLocaleString("fa-IR")}
                          </strong>
                        </p>
                      </div>
                    </div>

                    {/* Assigned Courses (Major -> Term -> Course) */}
                    <div className="rounded-2xl border border-line bg-surface p-4 text-xs">
                      <h3 className="flex items-center gap-1.5 font-extrabold text-brand">
                        <BookOpen className="h-4 w-4" aria-hidden="true" />
                        دروس ارائه‌شده (رشته ← ترم ← درس)
                      </h3>

                      {prof.courses.length === 0 ? (
                        <p className="mt-2 text-muted">هنوز درسی به این استاد تخصیص داده نشده است.</p>
                      ) : (
                        <div className="mt-3 space-y-2">
                          {prof.courses.map((c) => (
                            <div
                              key={c.assignmentId}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-recessed/50 p-3"
                            >
                              <div>
                                <p className="font-extrabold text-ink">{c.courseTitle}</p>
                                <p className="text-[11px] text-muted">
                                  {c.majorTitle} ← {c.semesterTitle}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                    c.approvalStatus === "approved"
                                      ? "bg-progress/15 text-progress"
                                      : c.approvalStatus === "rejected"
                                        ? "bg-line text-muted"
                                        : "bg-amber/20 text-ink"
                                  }`}
                                >
                                  {c.approvalStatus === "approved"
                                    ? "تأییدشده"
                                    : c.approvalStatus === "rejected"
                                      ? "ردشده"
                                      : "در انتظار"}
                                </span>
                                {c.approvalStatus !== "approved" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void runAction(
                                        `app-${c.assignmentId}`,
                                        {
                                          action: "update_assignment",
                                          assignmentId: c.assignmentId,
                                          status: "approved",
                                        },
                                        "درس استاد تأیید شد."
                                      )
                                    }
                                    className="btn-luxury-primary inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    تأیید
                                  </button>
                                )}
                                {c.approvalStatus !== "rejected" && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void runAction(
                                        `rej-${c.assignmentId}`,
                                        {
                                          action: "update_assignment",
                                          assignmentId: c.assignmentId,
                                          status: "rejected",
                                        },
                                        "درس استاد رد شد."
                                      )
                                    }
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-line bg-paper px-2.5 text-[11px] font-bold text-muted"
                                  >
                                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                    رد
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Direct Course Assignment */}
                      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                        <select
                          value={assignCourseId}
                          onChange={(e) => setAssignCourseId(e.target.value)}
                          className="min-h-[40px] flex-1 rounded-xl border border-line bg-paper px-3 text-xs font-bold text-ink"
                        >
                          {courses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.majorTitle} ← {c.semesterTitle} ← {c.title}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={!assignCourseId || busyKey === `assign-${prof.id}`}
                          onClick={() =>
                            void runAction(
                              `assign-${prof.id}`,
                              { action: "assign_course", professorId: prof.id, courseId: assignCourseId },
                              "درس جدید با وضعیت تأییدشده به استاد اختصاص یافت."
                            )
                          }
                          className="btn-luxury-primary inline-flex min-h-[40px] items-center gap-1 rounded-xl px-4 text-xs font-bold"
                        >
                          <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          تخصیص درس
                        </button>
                      </div>
                    </div>

                    {/* Professor Content Actions Audit Trail */}
                    <div className="rounded-2xl border border-line bg-surface p-4 text-xs">
                      <h3 className="flex items-center gap-1.5 font-extrabold text-brand">
                        <FileEdit className="h-4 w-4" aria-hidden="true" />
                        گزارش تمام اقدامات استاد (افزودن / ویرایش / حذف)
                      </h3>
                      {prof.actions.length === 0 ? (
                        <p className="mt-2 text-muted">
                          هنوز اقدامی روی جزوات، سؤالات یا بخش‌های درسی از این استاد ثبت نشده است.
                        </p>
                      ) : (
                        <ul className="mt-3 divide-y divide-line/60">
                          {prof.actions.map((act) => (
                            <li
                              key={act.id}
                              className="flex flex-wrap items-center justify-between gap-2 py-2"
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                    act.actionType === "delete"
                                      ? "bg-amber/25 text-ink"
                                      : act.actionType === "insert"
                                        ? "bg-progress/15 text-progress"
                                        : "bg-recessed text-brand"
                                  }`}
                                >
                                  {act.actionType === "delete" && (
                                    <Trash2 className="h-3 w-3 text-amber" aria-hidden="true" />
                                  )}
                                  {actionLabelFa(act.actionType)} {tableLabelFa(act.targetTable)}
                                </span>
                                <span className="font-bold text-ink">{act.targetTitle}</span>
                                <span className="text-[11px] text-muted">({act.courseTitle})</span>
                              </div>
                              <span className="text-[11px] text-muted">
                                {formatDateFa(act.createdAt)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Global Live Content Audit Log */}
      <section className="glass-surface rounded-3xl p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-ink">
          <FileEdit className="h-5 w-5 text-brand" aria-hidden="true" />
          آخرین تغییرات محتوایی در کل سایت (جزوات، سؤالات، بخش‌ها)
        </h2>
        {recentGlobalActions.length === 0 ? (
          <p className="mt-3 text-xs text-muted">
            پس از افزودن، ویرایش یا حذف هر جزوه یا سؤال، گزارش لحظه‌ای آن به‌صورت خودکار اینجا ثبت می‌شود.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-line/60 text-xs">
            {recentGlobalActions.map((act) => (
              <li key={act.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-brand">{act.actorName}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      act.actionType === "delete"
                        ? "bg-amber/25 text-ink"
                        : act.actionType === "insert"
                          ? "bg-progress/15 text-progress"
                          : "bg-recessed text-ink"
                    }`}
                  >
                    {actionLabelFa(act.actionType)} {tableLabelFa(act.targetTable)}
                  </span>
                  <span className="font-bold text-ink">{act.targetTitle}</span>
                  <span className="text-[11px] text-muted">({act.courseTitle})</span>
                </div>
                <span className="text-[11px] text-muted">{formatDateFa(act.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
