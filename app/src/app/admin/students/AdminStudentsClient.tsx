"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Users,
  XCircle,
} from "@/components/AppIcon";

type CourseOption = {
  id: string;
  title: string;
  instructor_name?: string | null;
};

type StudentEnrollment = {
  id: string;
  courseId: string;
  courseTitle: string;
  instructorName: string;
  startsAt: string;
  expiresAt: string;
  revokedAt: string | null;
  note: string;
  isActive: boolean;
  daysRemaining: number;
};

type StudentRequest = {
  id: string;
  courseId: string;
  courseTitle: string;
  status: "pending" | "approved" | "rejected";
  studentNote: string;
  createdAt: string;
};

type StudentRecord = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  createdAt: string;
  lastSignInAt: string | null;
  emailConfirmed: boolean;
  enrollments: StudentEnrollment[];
  requests: StudentRequest[];
  activity: {
    totalMinutes: number;
    totalVisits: number;
    activeDays: number;
    lastSeenAt: string | null;
  };
  security: {
    activeDevice: string | null;
    activeSessionUpdatedAt: string | null;
    displacedCount: number;
    riskLevel: "safe" | "watch" | "alert";
    recentEvents: Array<{
      eventType: string;
      deviceLabel: string;
      createdAt: string;
    }>;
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
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) return `${mins.toLocaleString("fa-IR")} دقیقه`;
  if (mins === 0) return `${hours.toLocaleString("fa-IR")} ساعت`;
  return `${hours.toLocaleString("fa-IR")} ساعت و ${mins.toLocaleString("fa-IR")} دقیقه`;
}

function translateAuditEvent(eventType: string): string {
  if (eventType === "displaced_other_device") return "هشدار: ورود از دستگاه دوم (جابه‌جایی نشست)";
  if (eventType === "admin_revoked") return "قطع نشست توسط مدیر سایت";
  if (eventType === "login") return "ورود عادی به حساب";
  return eventType;
}

export default function AdminStudentsClient() {
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "pending_req" | "active_sub" | "risk">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  // Per-student grant subscription form state
  const [grantCourseId, setGrantCourseId] = useState<string>("");
  const [grantDays, setGrantDays] = useState<number>(120);
  const [grantNote, setGrantNote] = useState<string>("");

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/students", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "خطا در دریافت اطلاعات دانشجویان.");
      }
      setStudents(data.students ?? []);
      setCourses(data.courses ?? []);
      if (data.courses?.length && !grantCourseId) {
        setGrantCourseId(data.courses[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در بارگذاری اطلاعات.");
    } finally {
      setLoading(false);
    }
  }, [grantCourseId]);

  useEffect(() => {
    void fetchStudents();
  }, [fetchStudents]);

  async function runAction(actionKey: string, payload: Record<string, unknown>, successMsg: string) {
    setBusyAction(actionKey);
    setToast(null);
    try {
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "عملیات با خطا مواجه شد.");
      }
      setToast(successMsg);
      setGrantNote("");
      await fetchStudents();
    } catch (err) {
      setToast(err instanceof Error ? err.message : "خطای غیرمنتظره رخ داد.");
    } finally {
      setBusyAction(null);
    }
  }

  const stats = useMemo(() => {
    const totalStudents = students.length;
    const activeSubscriptions = students.reduce(
      (acc, s) => acc + s.enrollments.filter((e) => e.isActive).length,
      0
    );
    const pendingRequests = students.reduce(
      (acc, s) => acc + s.requests.filter((r) => r.status === "pending").length,
      0
    );
    const securityAlerts = students.filter((s) => s.security.riskLevel !== "safe").length;
    return { totalStudents, activeSubscriptions, pendingRequests, securityAlerts };
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      if (filter === "pending_req" && !s.requests.some((r) => r.status === "pending")) return false;
      if (filter === "active_sub" && !s.enrollments.some((e) => e.isActive)) return false;
      if (filter === "risk" && s.security.riskLevel === "safe") return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q)
      );
    });
  }, [students, query, filter]);

  return (
    <div className="space-y-5">
      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="luxury-card-soft rounded-2xl p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-bold">کل حساب‌ها</span>
            <Users className="h-4 w-4 text-brand" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">
            {stats.totalStudents.toLocaleString("fa-IR")}
          </p>
        </div>

        <div className="luxury-card-soft rounded-2xl p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-bold">اشتراک‌های فعال</span>
            <UserCheck className="h-4 w-4 text-progress" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">
            {stats.activeSubscriptions.toLocaleString("fa-IR")}
          </p>
        </div>

        <div className="luxury-card-soft rounded-2xl p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-bold">درخواست در انتظار</span>
            <Clock className="h-4 w-4 text-amber" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">
            {stats.pendingRequests.toLocaleString("fa-IR")}
          </p>
        </div>

        <div className="luxury-card-soft rounded-2xl p-4">
          <div className="flex items-center justify-between text-muted">
            <span className="text-xs font-bold">هشدار امنیتی</span>
            <ShieldAlert className="h-4 w-4 text-amber" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-ink">
            {stats.securityAlerts.toLocaleString("fa-IR")}
          </p>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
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
            placeholder="جستجو با نام، ایمیل یا شماره موبایل..."
            className="min-h-[44px] w-full rounded-xl border border-line bg-paper pl-3 pr-10 text-sm text-ink"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all" as const, label: "همه" },
            { id: "pending_req" as const, label: "درخواست اشتراک" },
            { id: "active_sub" as const, label: "اشتراک فعال" },
            { id: "risk" as const, label: "هشدار امنیتی" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] rounded-xl px-3 text-xs font-bold transition-colors ${
                filter === tab.id
                  ? "bg-[#0E3B2E] text-[#FFFDF7] dark:bg-[#7FC8A9] dark:text-[#0C120F]"
                  : "border border-line bg-recessed text-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void fetchStudents()}
            aria-label="بروزرسانی لیست"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-recessed text-ink hover:border-brand/45"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      {toast && (
        <p
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-brand/40 bg-surface px-4 py-3 text-xs font-bold text-brand"
        >
          {toast}
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-amber/50 bg-paper px-4 py-3 text-xs font-bold text-ink"
        >
          {error}
        </div>
      )}

      {/* Students List */}
      {loading ? (
        <div className="flex min-h-[220px] items-center justify-center rounded-3xl border border-line bg-surface">
          <Loader2 className="h-6 w-6 animate-spin text-brand" aria-hidden="true" />
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="rounded-3xl border border-line bg-surface p-8 text-center text-sm text-muted">
          هیچ کاربری با این فیلتر یافت نشد.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredStudents.map((student) => {
            const isExpanded = expandedId === student.id;
            const activeSubs = student.enrollments.filter((e) => e.isActive);
            const pendingReqs = student.requests.filter((r) => r.status === "pending");

            return (
              <article
                key={student.id}
                className="glass-surface overflow-hidden rounded-3xl transition-colors"
              >
                {/* Summary Row */}
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : student.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-right hover:bg-recessed/40 sm:p-5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-extrabold text-ink">{student.fullName}</h2>
                      {student.role !== "student" && (
                        <span className="rounded-full border border-gold/55 bg-recessed px-2.5 py-0.5 text-[10px] font-extrabold text-brand">
                          {student.role === "admin" ? "مدیر سایت" : "استاد"}
                        </span>
                      )}
                      {pendingReqs.length > 0 && (
                        <span className="rounded-full bg-amber/20 px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
                          {pendingReqs.length.toLocaleString("fa-IR")} درخواست اشتراک
                        </span>
                      )}
                      {student.security.riskLevel === "alert" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber/25 px-2.5 py-0.5 text-[11px] font-extrabold text-ink">
                          <AlertTriangle className="h-3 w-3 text-amber" aria-hidden="true" />
                          هشدار اشتراک‌گذاری ({student.security.displacedCount.toLocaleString("fa-IR")})
                        </span>
                      ) : student.security.riskLevel === "watch" ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber/45 bg-paper px-2.5 py-0.5 text-[11px] font-bold text-muted">
                          <AlertTriangle className="h-3 w-3 text-amber" aria-hidden="true" />
                          نیازمند بررسی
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
                        {student.email || "—"}
                      </span>
                      <span dir="ltr" className="inline-flex items-center gap-1 font-mono">
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        {student.phone || "ثبت نشده"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-left text-xs">
                      <p className="font-extrabold text-brand">
                        {activeSubs.length.toLocaleString("fa-IR")} اشتراک فعال
                      </p>
                      <p className="text-[11px] text-muted">
                        فعالیت: {formatDurationFa(student.activity.totalMinutes)}
                      </p>
                    </div>
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-recessed text-ink">
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                  </div>
                </button>

                {/* Expanded Management Console */}
                {isExpanded && (
                  <div className="space-y-5 border-t border-line bg-recessed/35 p-4 sm:p-6">
                    {/* 1. Activity & Security Telemetry */}
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="rounded-2xl border border-line bg-surface p-4">
                        <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-brand">
                          <Activity className="h-4 w-4" aria-hidden="true" />
                          گزارش مدت فعالیت دانشجو
                        </h3>
                        <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                          <div className="rounded-xl bg-recessed/70 p-2.5">
                            <dt className="text-[11px] text-muted">مدت مطالعه ثبت‌شده</dt>
                            <dd className="mt-0.5 font-extrabold text-ink">
                              {formatDurationFa(student.activity.totalMinutes)}
                            </dd>
                          </div>
                          <div className="rounded-xl bg-recessed/70 p-2.5">
                            <dt className="text-[11px] text-muted">تعداد روزهای فعال</dt>
                            <dd className="mt-0.5 font-extrabold text-ink">
                              {student.activity.activeDays.toLocaleString("fa-IR")} روز (
                              {student.activity.totalVisits.toLocaleString("fa-IR")} بازدید)
                            </dd>
                          </div>
                          <div className="rounded-xl bg-recessed/70 p-2.5">
                            <dt className="text-[11px] text-muted">تاریخ عضویت</dt>
                            <dd className="mt-0.5 font-bold text-ink">
                              {formatDateFa(student.createdAt)}
                            </dd>
                          </div>
                          <div className="rounded-xl bg-recessed/70 p-2.5">
                            <dt className="text-[11px] text-muted">آخرین فعالیت / ورود</dt>
                            <dd className="mt-0.5 font-bold text-ink">
                              {formatDateFa(student.activity.lastSeenAt)}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="rounded-2xl border border-line bg-surface p-4">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-brand">
                            <Smartphone className="h-4 w-4" aria-hidden="true" />
                            نظارت امنیتی و جلوگیری از اشتراک‌گذاری
                          </h3>
                          <button
                            type="button"
                            disabled={busyAction === `kick-${student.id}`}
                            onClick={() =>
                              void runAction(
                                `kick-${student.id}`,
                                { action: "force_logout", targetUserId: student.id },
                                "نشست فعال دستگاه کاربر بلافاصله قطع شد."
                              )
                            }
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-amber/60 bg-amber/15 px-3 text-[11px] font-extrabold text-ink hover:bg-amber/25 disabled:opacity-50"
                          >
                            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                            قطع فوری نشست
                          </button>
                        </div>

                        <div className="mt-2.5 space-y-2 text-xs">
                          <p className="text-muted">
                            دستگاه فعال:{" "}
                            <span dir="ltr" className="font-mono text-[11px] text-ink">
                              {student.security.activeDevice || "نشست فعالی ندارد"}
                            </span>
                          </p>
                          <p className="text-muted">
                            تعداد ورود همزمان / جابه‌جایی دستگاه:{" "}
                            <strong className="text-ink">
                              {student.security.displacedCount.toLocaleString("fa-IR")} مرتبه
                            </strong>
                          </p>

                          {student.security.recentEvents.length > 0 && (
                            <ul className="mt-2 space-y-1 border-t border-line pt-2 text-[11px]">
                              {student.security.recentEvents.map((ev, idx) => (
                                <li
                                  key={idx}
                                  className="flex items-center justify-between gap-2 text-muted"
                                >
                                  <span
                                    className={
                                      ev.eventType === "displaced_other_device"
                                        ? "font-extrabold text-amber"
                                        : "text-ink"
                                    }
                                  >
                                    {translateAuditEvent(ev.eventType)}
                                  </span>
                                  <span>{formatDateFa(ev.createdAt)}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 2. Pending Subscription Requests */}
                    {pendingReqs.length > 0 && (
                      <div className="rounded-2xl border border-amber/45 bg-surface p-4">
                        <h3 className="text-xs font-extrabold text-ink">
                          درخواست‌های اشتراک در انتظار تأیید
                        </h3>
                        <div className="mt-3 space-y-2">
                          {pendingReqs.map((req) => (
                            <div
                              key={req.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-recessed/60 p-3 text-xs"
                            >
                              <div>
                                <p className="font-extrabold text-ink">{req.courseTitle}</p>
                                {req.studentNote && (
                                  <p className="mt-0.5 text-muted">توضیح: {req.studentNote}</p>
                                )}
                                <p className="mt-0.5 text-[11px] text-muted">
                                  ثبت: {formatDateFa(req.createdAt)}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={busyAction === `req-ok-${req.id}`}
                                  onClick={() =>
                                    void runAction(
                                      `req-ok-${req.id}`,
                                      {
                                        action: "handle_request",
                                        requestId: req.id,
                                        decision: "approved",
                                        durationDays: grantDays,
                                      },
                                      `درخواست تأیید شد و اشتراک ${grantDays.toLocaleString("fa-IR")} روزه فعال گردید.`
                                    )
                                  }
                                  className="btn-luxury-primary inline-flex min-h-[38px] items-center gap-1 rounded-xl px-3 text-xs font-bold"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  تأیید ({grantDays.toLocaleString("fa-IR")} روز)
                                </button>
                                <button
                                  type="button"
                                  disabled={busyAction === `req-no-${req.id}`}
                                  onClick={() =>
                                    void runAction(
                                      `req-no-${req.id}`,
                                      {
                                        action: "handle_request",
                                        requestId: req.id,
                                        decision: "rejected",
                                      },
                                      "درخواست اشتراک رد شد."
                                    )
                                  }
                                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-line bg-paper px-3 text-xs font-bold text-muted hover:text-ink"
                                >
                                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                  رد
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 3. Active & Past Subscriptions */}
                    <div className="rounded-2xl border border-line bg-surface p-4">
                      <h3 className="text-xs font-extrabold text-brand">
                        اشتراک‌های ثبت‌شده دانشجو ({student.enrollments.length.toLocaleString("fa-IR")})
                      </h3>
                      {student.enrollments.length === 0 ? (
                        <p className="mt-2 text-xs text-muted">
                          هنوز اشتراکی برای این دانشجو فعال نشده است.
                        </p>
                      ) : (
                        <div className="mt-3 space-y-2">
                          {student.enrollments.map((enr) => (
                            <div
                              key={enr.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-recessed/50 p-3 text-xs"
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-extrabold text-ink">{enr.courseTitle}</span>
                                  {enr.isActive ? (
                                    <span className="rounded-full bg-progress/15 px-2 py-0.5 text-[10px] font-bold text-progress">
                                      فعال · {enr.daysRemaining.toLocaleString("fa-IR")} روز مانده
                                    </span>
                                  ) : (
                                    <span className="rounded-full bg-line px-2 py-0.5 text-[10px] font-bold text-muted">
                                      {enr.revokedAt ? "لغو شده" : "منقضی شده"}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-[11px] text-muted">
                                  شروع: {formatDateFa(enr.startsAt)} · انقضا:{" "}
                                  {formatDateFa(enr.expiresAt)}
                                  {enr.note ? ` · ${enr.note}` : ""}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={busyAction === `ext-${enr.id}`}
                                  onClick={() =>
                                    void runAction(
                                      `ext-${enr.id}`,
                                      {
                                        action: "extend_enrollment",
                                        enrollmentId: enr.id,
                                        extraDays: 30,
                                      },
                                      "اشتراک ۳۰ روز دیگر تمدید شد."
                                    )
                                  }
                                  className="inline-flex min-h-[36px] items-center rounded-xl border border-brand/40 bg-paper px-3 text-[11px] font-bold text-brand hover:bg-recessed"
                                >
                                  تمدید +۳۰ روز
                                </button>
                                {enr.isActive && (
                                  <button
                                    type="button"
                                    disabled={busyAction === `rev-${enr.id}`}
                                    onClick={() =>
                                      void runAction(
                                        `rev-${enr.id}`,
                                        { action: "revoke_enrollment", enrollmentId: enr.id },
                                        "اشتراک این درس لغو شد."
                                      )
                                    }
                                    className="inline-flex min-h-[36px] items-center rounded-xl border border-amber/50 bg-amber/10 px-3 text-[11px] font-bold text-ink"
                                  >
                                    لغو اشتراک
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 4. Grant New Course Subscription Form */}
                    <div className="rounded-2xl border border-gold/50 bg-surface p-4">
                      <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-ink">
                        <PlusCircle className="h-4 w-4 text-brand" aria-hidden="true" />
                        فعال‌سازی مستقیم اشتراک درس برای {student.fullName}
                      </h3>
                      <div className="mt-3 grid gap-3 sm:grid-cols-4">
                        <select
                          value={grantCourseId}
                          onChange={(e) => setGrantCourseId(e.target.value)}
                          className="min-h-[42px] rounded-xl border border-line bg-paper px-3 text-xs font-bold text-ink sm:col-span-2"
                        >
                          {courses.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.title}
                              {c.instructor_name ? ` — ${c.instructor_name}` : ""}
                            </option>
                          ))}
                        </select>

                        <select
                          value={grantDays}
                          onChange={(e) => setGrantDays(Number(e.target.value))}
                          className="min-h-[42px] rounded-xl border border-line bg-paper px-3 text-xs font-bold text-ink"
                        >
                          <option value={30}>۳۰ روز (۱ ماه)</option>
                          <option value={90}>۹۰ روز (۳ ماه)</option>
                          <option value={120}>۱۲۰ روز (۱ ترم)</option>
                          <option value={180}>۱۸۰ روز (۶ ماه)</option>
                          <option value={365}>۳۶۵ روز (۱ سال)</option>
                        </select>

                        <button
                          type="button"
                          disabled={!grantCourseId || busyAction === `grant-${student.id}`}
                          onClick={() =>
                            void runAction(
                              `grant-${student.id}`,
                              {
                                action: "grant_enrollment",
                                userId: student.id,
                                courseId: grantCourseId,
                                durationDays: grantDays,
                                note: grantNote,
                              },
                              `اشتراک ${grantDays.toLocaleString("fa-IR")} روزه با موفقیت فعال شد.`
                            )
                          }
                          className="btn-luxury-primary inline-flex min-h-[42px] items-center justify-center rounded-xl px-4 text-xs font-extrabold disabled:opacity-50"
                        >
                          {busyAction === `grant-${student.id}` ? "در حال ثبت..." : "فعال‌سازی اشتراک"}
                        </button>

                        <input
                          type="text"
                          value={grantNote}
                          onChange={(e) => setGrantNote(e.target.value)}
                          placeholder="یادداشت ادمین (مثلاً: شماره رسید یا توضیح اختیاری)..."
                          className="min-h-[40px] rounded-xl border border-line bg-paper px-3 text-xs text-ink sm:col-span-4"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
