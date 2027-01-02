"use client";

import { useState, useTransition } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  FileJson,
  KeyRound,
  Layers,
  ShieldAlert,
  UserCheck,
} from "@/components/AppIcon";
import {
  createChapterAction,
  createCourseAction,
  createMajorAction,
  createSemesterAction,
  generateProfessorInviteAction,
  grantEnrollmentAction,
  importCourseJsonAction,
  reviewProfessorCourseAction,
  revokeEnrollmentAction,
  setPublishStatusAction,
  type ActionState,
} from "./actions";

export interface AdminDashboardProps {
  aalLevel: string;
  majors: Array<{ id: string; title: string; slug: string; status: string }>;
  semesters: Array<{ id: string; major_id: string; term_number: number; title: string; status: string }>;
  courses: Array<{ id: string; semester_id: string; title: string; slug: string; status: string }>;
  chapters: Array<{ id: string; course_id: string; title: string; status: string }>;
  enrollments: Array<{
    id: string;
    user_id: string;
    course_id: string;
    starts_at: string;
    expires_at: string;
    revoked_at: string | null;
    note: string | null;
  }>;
  pendingProfessorCourses: Array<{
    id: string;
    professor_id: string;
    course_id: string;
    approval_status: string;
  }>;
  draftQueue: Array<{
    id: string;
    table: "study_sections" | "question_prompts" | "flashcards" | "exam_night_items";
    label: string;
    source_ref: string;
    is_uncertain: boolean;
  }>;
}

type TabKey = "hierarchy" | "enrollments" | "professors" | "queue" | "json";

export default function AdminDashboardClient(props: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("hierarchy");
  const [feedback, setFeedback] = useState<ActionState | null>(null);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function runAction(fn: () => Promise<ActionState>) {
    setFeedback(null);
    startTransition(async () => {
      const res = await fn();
      setFeedback(res);
      if (res.ok && typeof res.data?.rawCode === "string") {
        setGeneratedCode(res.data.rawCode);
      }
    });
  }

  const tabs: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: "hierarchy", label: "ساختار درسی", icon: <Layers className="h-4 w-4" /> },
    { key: "enrollments", label: "اشتراک زمان‌دار", icon: <Clock className="h-4 w-4" /> },
    { key: "professors", label: "کد و تأیید استاد", icon: <KeyRound className="h-4 w-4" /> },
    {
      key: "queue",
      label: `صف تأیید (${props.draftQueue.length})`,
      icon: <CheckCircle2 className="h-4 w-4" />,
    },
    { key: "json", label: "ورود گروهی JSON", icon: <FileJson className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-6">
      {props.aalLevel !== "aal2" && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">تأیید دومرحله‌ای (2FA / TOTP) فعال نیست</p>
            <p className="mt-1 text-muted">
              برای حفظ امنیت، دیتابیس فقط به مدیر با سطح <code>aal2</code> اجازه ثبت و ویرایش می‌دهد. ابتدا در تنظیمات حساب مدیر TOTP را فعال کن.
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div
          role={feedback.ok ? "status" : "alert"}
          aria-live="polite"
          className={`rounded-2xl border p-4 text-sm ${
            feedback.ok
              ? "border-emerald-600/40 bg-emerald-600/10 text-emerald-900 dark:text-emerald-200"
              : "border-red-600/40 bg-red-600/10 text-red-900 dark:text-red-200"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {generatedCode && (
        <div className="rounded-2xl border-2 border-brand bg-surface p-4">
          <p className="text-xs font-bold text-brand">کد دعوت یک‌بارمصرف استاد (فقط همین یک بار قابل مشاهده است):</p>
          <p dir="ltr" className="mt-2 select-all font-mono text-lg font-extrabold tracking-widest">
            {generatedCode}
          </p>
        </div>
      )}

      <nav role="tablist" aria-label="تب‌های پنل مدیر" className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-2xl border px-4 py-2 text-sm font-bold transition ${
              activeTab === tab.key
                ? "border-brand bg-brand text-white"
                : "border-line bg-surface text-ink hover:border-brand/50"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === "hierarchy" && (
        <div className="grid gap-6 md:grid-cols-2">
          <form
            action={(fd) => runAction(() => createMajorAction(fd))}
            className="space-y-3 rounded-3xl border border-line bg-surface p-5"
          >
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <BookOpen className="h-4 w-4 text-brand" /> افزودن رشته جدید
            </h2>
            <input
              name="title"
              required
              placeholder="مثلاً: مهندسی کامپیوتر"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <input
              name="hairline_figure"
              defaultValue="terrain"
              placeholder="نام شکل Hairline (مثلاً terrain)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <button
              disabled={isPending}
              className="min-h-[44px] w-full rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-50"
            >
              ثبت رشته (پیش‌نویس)
            </button>
          </form>

          <form
            action={(fd) => runAction(() => createSemesterAction(fd))}
            className="space-y-3 rounded-3xl border border-line bg-surface p-5"
          >
            <h2 className="text-base font-extrabold">افزودن ترم به رشته</h2>
            <select
              name="major_id"
              required
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            >
              <option value="">انتخاب رشته...</option>
              {props.majors.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title} ({m.status})
                </option>
              ))}
            </select>
            <div className="grid grid-cols-3 gap-2">
              <input
                name="term_number"
                type="number"
                min={1}
                max={16}
                defaultValue={1}
                className="min-h-[44px] rounded-xl border border-line bg-canvas px-3 text-sm"
              />
              <input
                name="title"
                required
                placeholder="مثلاً: ترم ۱"
                className="col-span-2 min-h-[44px] rounded-xl border border-line bg-canvas px-3 text-sm"
              />
            </div>
            <button
              disabled={isPending}
              className="min-h-[44px] w-full rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-50"
            >
              ثبت ترم
            </button>
          </form>

          <form
            action={(fd) => runAction(() => createCourseAction(fd))}
            className="space-y-3 rounded-3xl border border-line bg-surface p-5"
          >
            <h2 className="text-base font-extrabold">افزودن درس با بخش‌های اختصاصی</h2>
            <select
              name="semester_id"
              required
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            >
              <option value="">انتخاب ترم...</option>
              {props.semesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
            <input
              name="title"
              required
              placeholder="نام درس (مثلاً: آناتومی سر و گردن)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <input
              name="section_types"
              defaultValue="درس‌نامه، نکات کلیدی، مثال حل‌شده"
              placeholder="بخش‌های اختصاصی این درس (با ویرگول جدا کنید)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <input
              name="price_label"
              placeholder="برچسب اشتراک (مثلاً: اشتراک ۶ ماهه)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <button
              disabled={isPending}
              className="min-h-[44px] w-full rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-50"
            >
              ثبت درس (پیش‌نویس)
            </button>
          </form>

          <form
            action={(fd) => runAction(() => createChapterAction(fd))}
            className="space-y-3 rounded-3xl border border-line bg-surface p-5"
          >
            <h2 className="text-base font-extrabold">افزودن فصل به درس</h2>
            <select
              name="course_id"
              required
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            >
              <option value="">انتخاب درس...</option>
              {props.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <input
              name="title"
              required
              placeholder="عنوان فصل (مثلاً: فصل ۱ — مفاهیم پایه)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <input
              name="preview_summary"
              placeholder="خلاصه کوتاه برای پیش‌نمایش قفل‌شده دانشجو"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <button
              disabled={isPending}
              className="min-h-[44px] w-full rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-50"
            >
              ثبت فصل
            </button>
          </form>
        </div>
      )}

      {activeTab === "enrollments" && (
        <div className="space-y-6">
          <form
            action={(fd) => runAction(() => grantEnrollmentAction(fd))}
            className="grid gap-3 rounded-3xl border border-line bg-surface p-5 md:grid-cols-2"
          >
            <h2 className="text-base font-extrabold md:col-span-2">فعال‌سازی زمان‌دار اشتراک درس</h2>
            <input
              name="student_identifier"
              required
              placeholder="شماره موبایل (09...) یا ایمیل دانشجو"
              className="min-h-[44px] rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <select
              name="course_id"
              required
              className="min-h-[44px] rounded-xl border border-line bg-canvas px-3 text-sm"
            >
              <option value="">انتخاب درس...</option>
              {props.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <label className="space-y-1 text-xs text-muted">
              <span>شروع اشتراک (اختیاری — پیش‌فرض همین الان)</span>
              <input
                name="starts_at"
                type="datetime-local"
                className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm text-ink"
              />
            </label>
            <label className="space-y-1 text-xs text-muted">
              <span>پایان اشتراک (الزامی)</span>
              <input
                name="expires_at"
                type="datetime-local"
                required
                className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm text-ink"
              />
            </label>
            <input
              name="note"
              placeholder="یادداشت مدیر (مثلاً شماره پیگیری واریز)"
              className="min-h-[44px] rounded-xl border border-line bg-canvas px-3 text-sm md:col-span-2"
            />
            <button
              disabled={isPending}
              className="min-h-[44px] rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-50 md:col-span-2"
            >
              فعال‌سازی اشتراک دانشجو
            </button>
          </form>

          <div className="rounded-3xl border border-line bg-surface p-5">
            <h3 className="mb-3 text-sm font-extrabold">آخرین اشتراک‌های ثبت‌شده</h3>
            <div className="space-y-2">
              {props.enrollments.length === 0 ? (
                <p className="text-sm text-muted">هنوز اشتراکی ثبت نشده است.</p>
              ) : (
                props.enrollments.map((en) => (
                  <div
                    key={en.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-canvas p-3 text-xs"
                  >
                    <div>
                      <span className="font-bold">تا: {new Date(en.expires_at).toLocaleDateString("fa-IR")}</span>
                      {en.note && <span className="mr-2 text-muted">({en.note})</span>}
                    </div>
                    {en.revoked_at ? (
                      <span className="text-red-600">لغوشده</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => runAction(() => revokeEnrollmentAction(en.id))}
                        className="min-h-[36px] rounded-lg border border-red-500/40 px-3 font-bold text-red-600"
                      >
                        لغو اشتراک
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "professors" && (
        <div className="grid gap-6 md:grid-cols-2">
          <form
            action={(fd) => runAction(() => generateProfessorInviteAction(fd))}
            className="space-y-3 rounded-3xl border border-line bg-surface p-5"
          >
            <h2 className="text-base font-extrabold">صدور کد تأیید یک‌بارمصرف استاد</h2>
            <input
              name="professor_label"
              required
              placeholder="نام استاد (مثلاً: دکتر محمدی)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <input
              name="bound_phone"
              placeholder="محدود به شماره موبایل استاد (اختیاری ولی پیشنهادی)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <input
              name="bound_email"
              type="email"
              placeholder="محدود به ایمیل استاد (اختیاری)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <input
              name="valid_days"
              type="number"
              min={1}
              max={90}
              defaultValue={7}
              placeholder="مدت اعتبار کد (روز)"
              className="min-h-[44px] w-full rounded-xl border border-line bg-canvas px-3 text-sm"
            />
            <button
              disabled={isPending}
              className="min-h-[44px] w-full rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:opacity-50"
            >
              تولید کد یک‌بارمصرف
            </button>
          </form>

          <div className="space-y-3 rounded-3xl border border-line bg-surface p-5">
            <h2 className="flex items-center gap-2 text-base font-extrabold">
              <UserCheck className="h-4 w-4 text-brand" /> درخواست‌های درس اساتید
            </h2>
            {props.pendingProfessorCourses.length === 0 ? (
              <p className="text-sm text-muted">درخواست در انتظار تأیید وجود ندارد.</p>
            ) : (
              props.pendingProfessorCourses.map((pc) => (
                <div
                  key={pc.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-canvas p-3 text-xs"
                >
                  <span>درخواست تدریس درس</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => runAction(() => reviewProfessorCourseAction(pc.id, "approved"))}
                      className="min-h-[36px] rounded-lg bg-brand px-3 font-bold text-white"
                    >
                      تأیید
                    </button>
                    <button
                      type="button"
                      onClick={() => runAction(() => reviewProfessorCourseAction(pc.id, "rejected"))}
                      className="min-h-[36px] rounded-lg border border-red-500/40 px-3 font-bold text-red-600"
                    >
                      رد
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === "queue" && (
        <div className="space-y-3 rounded-3xl border border-line bg-surface p-5">
          <h2 className="text-base font-extrabold">صف تأیید پیش‌نویس‌ها و موارد نامطمئن</h2>
          <p className="text-xs text-muted">
            هیچ محتوایی بدون تأیید شما برای دانشجو منتشر نمی‌شود. منبع هر مورد را بررسی کنید و سپس منتشر کنید.
          </p>
          {props.draftQueue.length === 0 ? (
            <p className="text-sm text-muted">صف تأیید خالی است.</p>
          ) : (
            props.draftQueue.map((item) => (
              <div
                key={`${item.table}-${item.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-canvas p-4"
              >
                <div className="space-y-1">
                  <p className="text-sm font-bold">{item.label}</p>
                  <p className="text-xs text-muted">منبع: {item.source_ref}</p>
                  {item.is_uncertain && (
                    <span className="inline-block rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                      نامطمئن — نیازمند بررسی دقیق
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    runAction(() => setPublishStatusAction(item.table, item.id, "published", true))
                  }
                  className="min-h-[44px] rounded-xl bg-brand px-4 text-xs font-bold text-white"
                >
                  تأیید و انتشار
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "json" && (
        <form
          action={(fd) => runAction(() => importCourseJsonAction(fd))}
          className="space-y-4 rounded-3xl border border-line bg-surface p-5"
        >
          <h2 className="text-base font-extrabold">ورود گروهی محتوا با فایل JSON (حالت پیش‌نویس)</h2>
          <p className="text-xs text-muted">
            همه موارد واردشده با وضعیت <code>draft</code> ذخیره می‌شوند و هر مورد باید دارای <code>source_ref</code> دقیق باشد. راهنمای ساخت فایل و پرامپت آماده در فایل <code>docs/JSON-IMPORT-TEMPLATE-AND-PROMPT.md</code> قرار دارد.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <select
              name="course_id"
              required
              className="min-h-[44px] rounded-xl border border-line bg-canvas px-3 text-sm"
            >
              <option value="">انتخاب درس...</option>
              {props.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
            <select
              name="chapter_id"
              required
              className="min-h-[44px] rounded-xl border border-line bg-canvas px-3 text-sm"
            >
              <option value="">انتخاب فصل...</option>
              {props.chapters.map((ch) => (
                <option key={ch.id} value={ch.id}>
                  {ch.title}
                </option>
              ))}
            </select>
          </div>
          <textarea
            name="json_payload"
            required
            rows={12}
            dir="ltr"
            placeholder='{"version":"1.0","source_document_name":"جزوه فصل ۱","sections":[],"questions":[],"flashcards":[],"exam_night_items":[]}'
            className="w-full rounded-2xl border border-line bg-canvas p-3 font-mono text-xs"
          />
          <button
            disabled={isPending}
            className="min-h-[44px] rounded-xl bg-brand px-6 text-sm font-bold text-white disabled:opacity-50"
          >
            اعتبارسنجی و ورود به صف پیش‌نویس
          </button>
        </form>
      )}
    </div>
  );
}
