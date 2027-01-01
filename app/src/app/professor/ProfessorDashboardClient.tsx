"use client";

import { useState, useTransition } from "react";
import { BarChart3, Download, FilePlus2, Printer } from "lucide-react";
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

interface ReportRow {
  user_id: string;
  full_name: string;
  phone: string;
  email: string;
  active_days: number;
  total_visits: number;
  last_seen_at: string;
}

export default function ProfessorDashboardClient(props: ProfessorDashboardProps) {
  const [selectedCourseId, setSelectedCourseId] = useState(
    props.approvedCourses[0]?.id ?? ""
  );
  const [tab, setTab] = useState<"content" | "analytics">("content");
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [reportRows, setReportRows] = useState<ReportRow[]>([]);
  const [reportSummary, setReportSummary] = useState<{
    studentCount: number;
    totalVisits: number;
  } | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [feedback, setFeedback] = useState<ProfessorActionState | null>(null);
  const [isPending, startTransition] = useTransition();

  const courseChapters = props.chapters.filter((c) => c.course_id === selectedCourseId);

  function runAction(fn: () => Promise<ProfessorActionState>) {
    setFeedback(null);
    startTransition(async () => {
      const res = await fn();
      setFeedback(res);
    });
  }

  async function loadMonthlyReport() {
    if (!selectedCourseId) return;
    setLoadingReport(true);
    try {
      const res = await fetch(
        `/api/professor/monthly-report?courseId=${encodeURIComponent(
          selectedCourseId
        )}&month=${encodeURIComponent(month)}&format=json`
      );
      const data = await res.json();
      if (res.ok) {
        setReportRows(data.rows ?? []);
        setReportSummary({
          studentCount: data.studentCount ?? 0,
          totalVisits: data.totalVisits ?? 0,
        });
      } else {
        setFeedback({ ok: false, message: data.error ?? "خطا در دریافت آمار ماهانه" });
      }
    } finally {
      setLoadingReport(false);
    }
  }

  return (
    <div className="space-y-6">
      {props.pendingCourses.length > 0 && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs">
          <span className="font-bold">دروس در انتظار تأیید مدیر کل: </span>
          {props.pendingCourses.map((c) => c.title).join("، ")}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-surface p-5 print:hidden">
        <div className="space-y-1">
          <label className="block text-xs font-bold text-muted">درس فعال برای مدیریت و گزارش‌گیری</label>
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="min-h-[44px] min-w-[240px] rounded-xl border border-line bg-canvas px-3 text-sm font-bold"
          >
            {props.approvedCourses.length === 0 ? (
              <option value="">هنوز درسی برای شما تأیید نشده است</option>
            ) : (
              props.approvedCourses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("content")}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-2xl border px-4 text-sm font-bold ${
              tab === "content"
                ? "border-brand bg-brand text-white"
                : "border-line bg-canvas text-ink"
            }`}
          >
            <FilePlus2 className="h-4 w-4" /> افزودن محتوا و سؤال
          </button>
          <button
            type="button"
            onClick={() => setTab("analytics")}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-2xl border px-4 text-sm font-bold ${
              tab === "analytics"
                ? "border-brand bg-brand text-white"
                : "border-line bg-canvas text-ink"
            }`}
          >
            <BarChart3 className="h-4 w-4" /> آمار ماهانه و خروجی
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl border p-4 text-sm print:hidden ${
            feedback.ok
              ? "border-emerald-600/40 bg-emerald-600/10 text-emerald-900 dark:text-emerald-200"
              : "border-red-600/40 bg-red-600/10 text-red-900 dark:text-red-200"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {tab === "content" && selectedCourseId && (
        <div className="grid gap-6 md:grid-cols-2">
          <form
            action={(fd) => runAction(() => professorAddSectionAction(fd))}
            className="space-y-3 rounded-3xl border border-line bg-surface p-5"
          >
            <h2 className="text-base font-extrabold">افزودن بخش مطالعه (ارسال به صف تأیید مدیر)</h2>
            <input type="hidden" name="course_id" value={selectedCourseId} />
            <select
              name="chapter_id"
              required
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            >
              <option value="">انتخاب فصل...</option>
              {courseChapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.title}
                </option>
              ))}
            </select>
            <input
              name="section_type"
              defaultValue="درس‌نامه"
              placeholder="نوع بخش (مثلاً درس‌نامه، نکات کلیدی)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <input
              name="title"
              required
              placeholder="عنوان بخش مطالعه"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <textarea
              name="content_md"
              required
              rows={5}
              placeholder="متن بخش (فقط مطابق جزوه و منبع رسمی درس)"
              className="w-full rounded-xl border border-line bg-canvas p-3 text-sm"
            />
            <input
              name="source_ref"
              required
              placeholder="محل دقیق در منبع (مثلاً: جزوه جلسه ۳، صفحه ۱۲)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <label className="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" name="is_uncertain" />
              مورد نامطمئن است و نیاز به بازبینی دقیق دارد
            </label>
            <button
              disabled={isPending}
              className="min-h-[44px] w-full rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-50"
            >
              ثبت پیش‌نویس بخش
            </button>
          </form>

          <form
            action={(fd) => runAction(() => professorAddQuestionAction(fd))}
            className="space-y-3 rounded-3xl border border-line bg-surface p-5"
          >
            <h2 className="text-base font-extrabold">افزودن سؤال جدید به بانک سؤال درس</h2>
            <input type="hidden" name="course_id" value={selectedCourseId} />
            <select
              name="chapter_id"
              required
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            >
              <option value="">انتخاب فصل...</option>
              {courseChapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.title}
                </option>
              ))}
            </select>
            <select
              name="q_type"
              defaultValue="mcq"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            >
              <option value="mcq">چندگزینه‌ای</option>
              <option value="descriptive">تشریحی</option>
              <option value="true_false">درست / غلط</option>
              <option value="fill_blank">جای خالی</option>
              <option value="matching">وصل‌کردنی</option>
              <option value="ordering">مرتب‌سازی</option>
            </select>
            <textarea
              name="prompt"
              required
              rows={3}
              placeholder="صورت سؤال"
              className="w-full rounded-xl border border-line bg-canvas p-3 text-sm"
            />
            <textarea
              name="options_raw"
              rows={3}
              placeholder="برای سؤال گزینه‌ای: هر گزینه را در یک خط بنویسید"
              className="w-full rounded-xl border border-line bg-canvas p-3 text-sm"
            />
            <input
              name="correct_answer"
              required
              placeholder="پاسخ صحیح (در جدول امن question_keys ذخیره می‌شود)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <input
              name="explanation"
              placeholder="توضیح تشریحی پاسخ"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <input
              name="source_ref"
              required
              placeholder="محل دقیق در منبع (مثلاً: جزوه جلسه ۴، اسلاید ۹)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <div className="flex flex-wrap gap-4 text-xs text-muted">
              <label className="flex items-center gap-2">
                <input type="checkbox" name="is_important" /> سؤال مهم شب امتحان
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" name="is_uncertain" /> نامطمئن
              </label>
            </div>
            <button
              disabled={isPending}
              className="min-h-[44px] w-full rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-50"
            >
              ثبت پیش‌نویس سؤال
            </button>
          </form>
        </div>
      )}

      {tab === "analytics" && selectedCourseId && (
        <div className="space-y-5 rounded-3xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
            <label className="space-y-1 text-xs text-muted">
              <span>انتخاب ماه گزارش (میلادی YYYY-MM)</span>
              <input
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="block min-h-[44px] rounded-xl border border-line bg-canvas px-3 text-sm text-ink"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={loadMonthlyReport}
                disabled={loadingReport}
                className="min-h-[44px] rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-50"
              >
                {loadingReport ? "در حال بارگذاری..." : "نمایش آمار ماه"}
              </button>
              <a
                href={`/api/professor/monthly-report?courseId=${encodeURIComponent(
                  selectedCourseId
                )}&month=${encodeURIComponent(month)}&format=csv`}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-canvas px-4 text-sm font-bold"
              >
                <Download className="h-4 w-4" /> دانلود Excel / CSV
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-canvas px-4 text-sm font-bold"
              >
                <Printer className="h-4 w-4" /> چاپ / ذخیره PDF فارسی
              </button>
            </div>
          </div>

          {reportSummary && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-canvas p-4">
                <p className="text-xs text-muted">دانشجویان فعال در ماه {month}</p>
                <p className="mt-1 text-2xl font-extrabold text-brand">
                  {reportSummary.studentCount} نفر
                </p>
              </div>
              <div className="rounded-2xl border border-line bg-canvas p-4">
                <p className="text-xs text-muted">مجموع ورودها به این درس</p>
                <p className="mt-1 text-2xl font-extrabold text-brand">
                  {reportSummary.totalVisits} بار
                </p>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-muted">
                  <th className="py-2">نام دانشجو</th>
                  <th className="py-2">شماره موبایل</th>
                  <th className="py-2">روزهای حضور</th>
                  <th className="py-2">تعداد ورود</th>
                  <th className="py-2">آخرین بازدید</th>
                </tr>
              </thead>
              <tbody>
                {reportRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-xs text-muted">
                      برای مشاهده جدول، روی «نمایش آمار ماه» کلیک کنید.
                    </td>
                  </tr>
                ) : (
                  reportRows.map((r) => (
                    <tr key={r.user_id} className="border-b border-line/60">
                      <td className="py-2.5 font-bold">{r.full_name}</td>
                      <td dir="ltr" className="py-2.5 text-right font-mono text-xs">
                        {r.phone}
                      </td>
                      <td className="py-2.5">{r.active_days} روز</td>
                      <td className="py-2.5">{r.total_visits}</td>
                      <td className="py-2.5 text-xs text-muted">
                        {new Date(r.last_seen_at).toLocaleDateString("fa-IR")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
