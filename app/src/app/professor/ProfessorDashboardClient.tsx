"use client";

import { useState, useTransition } from "react";
import {
  BarChart3,
  BookOpen,
  Download,
  FilePlus2,
  HelpCircle,
  Printer,
} from "@/components/AppIcon";
import {
  professorAddQuestionAction,
  professorAddSectionAction,
  type ProfessorActionState,
} from "./actions";

export interface ProfessorDashboardProps {
  professorName: string;
  approvedCourses: Array<{ id: string; title: string; section_types: string[] }>;
  pendingCourses: Array<{ id: string; title: string }>;
  chapters: Array<{ id: string; course_id: string; title: string }>;
}

type MonthlyReportRow = {
  user_id: string;
  full_name: string;
  masked_phone: string;
  active_days: number;
  total_visits: number;
  last_seen_at: string;
};

type TabKey = "report" | "section" | "question";

export default function ProfessorDashboardClient({
  professorName,
  approvedCourses,
  pendingCourses,
  chapters,
}: ProfessorDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("report");
  const [selectedCourseId, setSelectedCourseId] = useState<string>(approvedCourses[0]?.id ?? "");
  const [month, setMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [reportRows, setReportRows] = useState<MonthlyReportRow[]>([]);
  const [calendarNote, setCalendarNote] = useState<string>("");
  const [reportMeta, setReportMeta] = useState<{ studentCount: number; totalVisits: number } | null>(
    null
  );
  const [reportError, setReportError] = useState<string | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  const [feedback, setFeedback] = useState<ProfessorActionState | null>(null);
  const [isPending, startTransition] = useTransition();

  const courseChapters = chapters.filter((ch) => ch.course_id === selectedCourseId);

  async function loadMonthlyReport() {
    if (!selectedCourseId) return;
    setLoadingReport(true);
    setReportError(null);
    try {
      const res = await fetch(
        `/api/professor/monthly-report?courseId=${encodeURIComponent(selectedCourseId)}&month=${encodeURIComponent(month)}`
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReportError(data.error ?? "خطا در دریافت گزارش ماهانه.");
      } else {
        setReportRows(data.rows ?? []);
        setCalendarNote(data.calendarNote ?? "");
        setReportMeta({
          studentCount: data.studentCount ?? 0,
          totalVisits: data.totalVisits ?? 0,
        });
      }
    } catch {
      setReportError("ارتباط با سرور برای دریافت گزارش برقرار نشد.");
    } finally {
      setLoadingReport(false);
    }
  }

  function handleSectionSubmit(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await professorAddSectionAction(formData);
      setFeedback(res);
    });
  }

  function handleQuestionSubmit(formData: FormData) {
    setFeedback(null);
    startTransition(async () => {
      const res = await professorAddQuestionAction(formData);
      setFeedback(res);
    });
  }

  if (approvedCourses.length === 0) {
    return (
      <section className="space-y-3 rounded-3xl border border-line bg-surface p-6">
        <h2 className="text-lg font-extrabold">در انتظار تأیید دروس شما</h2>
        <p className="text-sm text-muted">
          استاد {professorName} عزیز، هنوز درسی برای حساب شما تأیید نشده است.
          {pendingCourses.length > 0
            ? ` (${pendingCourses.length} درخواست در صف بررسی مدیر کل است.)`
            : ""}
        </p>
      </section>
    );
  }

  const tabs: Array<{ key: TabKey; label: string; icon: typeof BarChart3 }> = [
    { key: "report", label: "آمار ماهانه و خروجی", icon: BarChart3 },
    { key: "section", label: "افزودن درس‌نامه", icon: FilePlus2 },
    { key: "question", label: "افزودن سؤال", icon: HelpCircle },
  ];

  const selectedCourseTitle =
    approvedCourses.find((c) => c.id === selectedCourseId)?.title ?? "درس";

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-brand" aria-hidden="true" />
          <label htmlFor="prof-course-select" className="text-xs font-bold text-muted">
            درس فعال:
          </label>
          <select
            id="prof-course-select"
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="min-h-[44px] rounded-xl border border-line bg-paper px-3 text-sm font-bold"
          >
            {approvedCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>

        <div role="tablist" aria-label="تب‌های پنل استاد" className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.key)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold ${
                  active
                    ? "border-brand bg-brand text-white dark:text-paper"
                    : "border-line bg-paper text-muted hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <p
          role={feedback.ok ? "status" : "alert"}
          aria-live="polite"
          className={`no-print rounded-2xl border p-4 text-sm font-bold ${
            feedback.ok
              ? "border-brand/40 bg-brand/10 text-brand"
              : "border-amber/40 bg-amber/10 text-amber"
          }`}
        >
          {feedback.message}
        </p>
      )}

      {/* TAB 1: MONTHLY REPORT + SAFE CSV + PRINT-ONLY PDF */}
      {activeTab === "report" && (
        <section className="space-y-4 rounded-3xl border border-line bg-surface p-6">
          <div className="no-print flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="report-month-input" className="mb-1 block text-xs font-bold text-muted">
                ماه گزارش (میلادی YYYY-MM):
              </label>
              <input
                id="report-month-input"
                type="month"
                dir="ltr"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="min-h-[44px] rounded-xl border border-line bg-paper px-3 text-sm"
              />
            </div>

            <button
              type="button"
              disabled={loadingReport}
              onClick={loadMonthlyReport}
              className="min-h-[44px] rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-60 dark:text-paper"
            >
              {loadingReport ? "در حال دریافت..." : "مشاهده آمار ماهانه"}
            </button>

            <a
              href={`/api/professor/monthly-report?courseId=${encodeURIComponent(selectedCourseId)}&month=${encodeURIComponent(month)}&format=csv`}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-paper px-4 text-sm font-bold text-ink"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              دانلود Excel / CSV امن
            </a>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-paper px-4 text-sm font-bold text-ink"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              چاپ / ذخیره PDF جدول
            </button>
          </div>

          {reportError && (
            <p role="alert" aria-live="polite" className="no-print text-sm font-bold text-amber">
              {reportError}
            </p>
          )}

          <div className="print-report-area space-y-3">
            <div className="space-y-1">
              <h2 className="text-base font-extrabold">
                گزارش حضور ماهانه — {selectedCourseTitle} ({month})
              </h2>
              {calendarNote && <p className="text-xs text-muted">{calendarNote}</p>}
              {reportMeta && (
                <p className="text-xs font-bold text-brand">
                  تعداد دانشجویان فعال: {reportMeta.studentCount} | مجموع ورودها:{" "}
                  {reportMeta.totalVisits}
                </p>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right text-sm">
                <thead>
                  <tr className="border-b border-line bg-paper text-xs text-muted">
                    <th className="p-3">نام دانشجو</th>
                    <th className="p-3">موبایل (ماسک‌شده)</th>
                    <th className="p-3">روزهای حضور</th>
                    <th className="p-3">مجموع ورودها</th>
                    <th className="p-3">آخرین بازدید (تهران)</th>
                  </tr>
                </thead>
                <tbody>
                  {reportRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-xs text-muted">
                        دکمه‌ی «مشاهده آمار ماهانه» را بزنید یا برای این ماه هنوز بازدیدی ثبت نشده است.
                      </td>
                    </tr>
                  ) : (
                    reportRows.map((row) => (
                      <tr key={row.user_id} className="border-b border-line/60">
                        <td className="p-3 font-bold">{row.full_name}</td>
                        <td className="p-3" dir="ltr">
                          {row.masked_phone}
                        </td>
                        <td className="p-3">{row.active_days}</td>
                        <td className="p-3">{row.total_visits}</td>
                        <td className="p-3 text-xs text-muted">
                          {new Date(row.last_seen_at).toLocaleString("fa-IR", {
                            timeZone: "Asia/Tehran",
                          })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: ADD STUDY SECTION */}
      {activeTab === "section" && (
        <form
          action={handleSectionSubmit}
          className="no-print space-y-4 rounded-3xl border border-line bg-surface p-6"
        >
          <input type="hidden" name="course_id" value={selectedCourseId} />
          <h2 className="text-lg font-extrabold">ثبت پیش‌نویس درس‌نامه</h2>

          <div>
            <label htmlFor="sec-chapter" className="mb-1 block text-xs font-bold text-muted">
              فصل:
            </label>
            <select
              id="sec-chapter"
              name="chapter_id"
              required
              className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm"
            >
              {courseChapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sec-title" className="mb-1 block text-xs font-bold text-muted">
                عنوان بخش:
              </label>
              <input
                id="sec-title"
                name="title"
                required
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="sec-source" className="mb-1 block text-xs font-bold text-muted">
                محل دقیق منبع (صفحه / بخش جزوه):
              </label>
              <input
                id="sec-source"
                name="source_ref"
                required
                placeholder="مثلاً: جزوه صفحه ۱۲، پاراگراف ۲"
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sec-content" className="mb-1 block text-xs font-bold text-muted">
              متن درس‌نامه (پشتیبانی از Markdown):
            </label>
            <textarea
              id="sec-content"
              name="content_md"
              rows={6}
              required
              className="w-full rounded-xl border border-line bg-paper p-3 text-sm"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-bold">
            <input type="checkbox" name="is_uncertain" className="h-4 w-4" />
            نیازمند بازبینی دقیق‌تر (نامطمئن)
          </label>

          <button
            type="submit"
            disabled={isPending}
            className="min-h-[44px] rounded-xl bg-brand px-5 text-sm font-bold text-white disabled:opacity-60 dark:text-paper"
          >
            {isPending ? "در حال ثبت..." : "ارسال پیش‌نویس برای تأیید مدیر"}
          </button>
        </form>
      )}

      {/* TAB 3: ADD QUESTION (ATOMIC PROMPT + KEY) */}
      {activeTab === "question" && (
        <form
          action={handleQuestionSubmit}
          className="no-print space-y-4 rounded-3xl border border-line bg-surface p-6"
        >
          <input type="hidden" name="course_id" value={selectedCourseId} />
          <h2 className="text-lg font-extrabold">ثبت اتمیک پیش‌نویس سؤال و کلید پاسخ</h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="q-chapter" className="mb-1 block text-xs font-bold text-muted">
                فصل:
              </label>
              <select
                id="q-chapter"
                name="chapter_id"
                required
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm"
              >
                {courseChapters.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="q-type" className="mb-1 block text-xs font-bold text-muted">
                نوع سؤال:
              </label>
              <select
                id="q-type"
                name="q_type"
                defaultValue="mcq"
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm"
              >
                <option value="mcq">چهارگزینه‌ای (MCQ)</option>
                <option value="true_false">درست / غلط</option>
                <option value="fill_blank">جای خالی</option>
                <option value="descriptive">تشریحی</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="q-prompt" className="mb-1 block text-xs font-bold text-muted">
              صورت سؤال:
            </label>
            <textarea
              id="q-prompt"
              name="prompt"
              rows={3}
              required
              className="w-full rounded-xl border border-line bg-paper p-3 text-sm"
            />
          </div>

          <div>
            <label htmlFor="q-options" className="mb-1 block text-xs font-bold text-muted">
              گزینه‌ها (فقط برای MCQ، هر گزینه در یک خط — شناسه‌ها خودکار a، b، c، d می‌شوند):
            </label>
            <textarea
              id="q-options"
              name="options_raw"
              rows={4}
              className="w-full rounded-xl border border-line bg-paper p-3 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="q-answer" className="mb-1 block text-xs font-bold text-muted">
                پاسخ صحیح (برای MCQ مثل a، برای درست/غلط true یا false):
              </label>
              <input
                id="q-answer"
                name="correct_answer"
                required
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="q-source" className="mb-1 block text-xs font-bold text-muted">
                محل دقیق منبع (source_ref):
              </label>
              <input
                id="q-source"
                name="source_ref"
                required
                className="min-h-[44px] w-full rounded-xl border border-line bg-paper px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="q-explanation" className="mb-1 block text-xs font-bold text-muted">
              توضیح آموزشی پس از پاسخ:
            </label>
            <textarea
              id="q-explanation"
              name="explanation"
              rows={2}
              className="w-full rounded-xl border border-line bg-paper p-3 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="min-h-[44px] rounded-xl bg-brand px-5 text-sm font-bold text-white disabled:opacity-60 dark:text-paper"
          >
            {isPending ? "در حال ثبت..." : "ثبت اتمیک سؤال و کلید پاسخ"}
          </button>
        </form>
      )}
    </div>
  );
}
