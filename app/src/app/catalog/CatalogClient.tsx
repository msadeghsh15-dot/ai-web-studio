"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, Lock, Unlock } from "lucide-react";
import MajorVisualBadge from "@/components/MajorVisualBadge";
import { requestCourseActivationAction } from "./actions";

export type CatalogMajor = {
  id: string;
  title: string;
  hairline_figure: string;
};

export type CatalogSemester = {
  id: string;
  major_id: string;
  term_number: number;
  title: string;
};

export type CatalogCourse = {
  id: string;
  semester_id: string;
  title: string;
  description: string;
  price_label: string;
};

export default function CatalogClient({
  isLoggedIn,
  majors,
  semesters,
  courses,
  activeExpiresByCourse,
  pendingRequestCourseIds,
}: {
  isLoggedIn: boolean;
  majors: CatalogMajor[];
  semesters: CatalogSemester[];
  courses: CatalogCourse[];
  activeExpiresByCourse: Record<string, string>;
  pendingRequestCourseIds: string[];
}) {
  const [selectedMajorId, setSelectedMajorId] = useState<string>("all");
  const [pendingSet, setPendingSet] = useState<Set<string>>(new Set(pendingRequestCourseIds));
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const majorById = new Map(majors.map((m) => [m.id, m]));

  const filteredSemesters = semesters.filter(
    (s) => selectedMajorId === "all" || s.major_id === selectedMajorId
  );

  const visibleSemesterGroups = filteredSemesters
    .map((sem) => ({
      sem,
      semCourses: courses.filter((c) => c.semester_id === sem.id),
    }))
    .filter((group) => group.semCourses.length > 0);

  function handleRequestActivation(courseId: string) {
    setFeedback(null);
    startTransition(async () => {
      const res = await requestCourseActivationAction(courseId);
      setFeedback(res.message);
      if (res.ok) {
        setPendingSet((prev) => new Set(prev).add(courseId));
      }
    });
  }

  return (
    <div className="space-y-6">
      {majors.length > 0 && (
        <div
          role="group"
          aria-label="فیلتر رشته تحصیلی"
          className="animate-fade-up flex flex-wrap gap-2"
        >
          <button
            type="button"
            aria-pressed={selectedMajorId === "all"}
            onClick={() => setSelectedMajorId("all")}
            className={`min-h-[44px] rounded-full border px-4 text-xs font-bold motion-safe:transition-all ${
              selectedMajorId === "all"
                ? "border-gold/60 bg-brand text-white shadow-sm dark:text-[#0C120F]"
                : "border-line bg-surface text-muted hover:border-brand/40 hover:text-ink"
            }`}
          >
            همه رشته‌ها
          </button>
          {majors.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={selectedMajorId === m.id}
              onClick={() => setSelectedMajorId(m.id)}
              className={`min-h-[44px] rounded-full border px-4 text-xs font-bold motion-safe:transition-all ${
                selectedMajorId === m.id
                  ? "border-gold/60 bg-brand text-white shadow-sm dark:text-[#0C120F]"
                  : "border-line bg-surface text-muted hover:border-brand/40 hover:text-ink"
              }`}
            >
              {m.title}
            </button>
          ))}
        </div>
      )}

      {feedback && (
        <p
          role="status"
          aria-live="polite"
          className="animate-fade-up rounded-2xl border border-gold/45 bg-recessed p-4 text-sm font-bold text-ink"
        >
          {feedback}
        </p>
      )}

      {visibleSemesterGroups.length === 0 ? (
        <div className="animate-fade-up luxury-panel flex flex-col items-center gap-5 rounded-[1.75rem] p-7 text-center sm:p-10">
          <img
            src="/media/empty-desk.webp"
            alt="میز مطالعه آماده و آرام"
            width={280}
            height={210}
            loading="lazy"
            className="h-44 w-auto rounded-2xl border border-line object-cover shadow-sm"
          />
          <div className="max-w-md space-y-2">
            <h2 className="text-lg font-extrabold text-ink">
              {courses.length === 0
                ? "فهرست دروس این ترم در حال آماده‌سازی است"
                : "برای این رشته هنوز درسی منتشر نشده است"}
            </h2>
            <p className="text-sm leading-7 text-muted">
              {courses.length === 0
                ? "به‌زودی درس‌های جدید همراه با جزوه، فلش‌کارت و آزمون استاندارد در این کتابخانه قرار می‌گیرند. هم‌اکنون می‌توانید حساب دانشجویی خود را آماده کنید."
                : "می‌توانید فیلتر را روی «همه رشته‌ها» بگذارید تا سایر درس‌های منتشرشده را ببینید."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {selectedMajorId !== "all" ? (
              <button
                type="button"
                onClick={() => setSelectedMajorId("all")}
                className="btn-luxury-primary inline-flex min-h-[48px] items-center rounded-2xl px-6 text-sm font-bold"
              >
                نمایش همه رشته‌ها
              </button>
            ) : !isLoggedIn ? (
              <>
                <Link
                  href="/auth/register"
                  className="btn-luxury-primary inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-6 text-sm font-bold"
                >
                  ساخت حساب دانشجویی
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/"
                  className="inline-flex min-h-[48px] items-center rounded-2xl border border-line bg-recessed px-5 text-sm font-bold text-ink transition-colors hover:border-brand/40"
                >
                  بازگشت به صفحه اصلی
                </Link>
              </>
            ) : (
              <Link
                href="/"
                className="btn-luxury-primary inline-flex min-h-[48px] items-center rounded-2xl px-6 text-sm font-bold"
              >
                بازگشت به صفحه اصلی
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {visibleSemesterGroups.map(({ sem, semCourses }, groupIdx) => {
            const major = majorById.get(sem.major_id);
            const staggerClass =
              groupIdx === 0 ? "stagger-1" : groupIdx === 1 ? "stagger-2" : "stagger-3";

            return (
              <section key={sem.id} className={`animate-fade-up ${staggerClass} space-y-3`}>
                <div className="flex items-center gap-3">
                  <MajorVisualBadge figure={major?.hairline_figure} size={48} />
                  <div>
                    <p className="text-xs font-bold text-muted">
                      {major?.title ?? "رشته"} ← ترم {sem.term_number.toLocaleString("fa-IR")}
                    </p>
                    <h2 className="text-lg font-extrabold text-ink">{sem.title}</h2>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {semCourses.map((course) => {
                    const expiresAt = activeExpiresByCourse[course.id];
                    const isUnlocked = Boolean(expiresAt);
                    const isRequested = pendingSet.has(course.id);

                    return (
                      <article
                        key={course.id}
                        className="card-interactive flex flex-col justify-between rounded-3xl border border-line bg-surface p-5"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base font-extrabold text-ink">{course.title}</h3>
                            {isUnlocked ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-progress/15 px-3 py-1 text-xs font-bold text-progress">
                                <Unlock className="h-3.5 w-3.5" aria-hidden="true" /> فعال تا{" "}
                                {new Date(expiresAt).toLocaleDateString("fa-IR")}
                              </span>
                            ) : isRequested ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-gold/45 bg-recessed px-3 py-1 text-xs font-bold text-ink">
                                <Clock className="h-3.5 w-3.5 text-brand" aria-hidden="true" /> در انتظار تأیید
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-line bg-recessed px-3 py-1 text-xs font-bold text-muted">
                                <Lock className="h-3.5 w-3.5" aria-hidden="true" /> قفل‌شده
                              </span>
                            )}
                          </div>
                          {course.description && (
                            <p className="text-sm leading-7 text-muted">{course.description}</p>
                          )}
                          {course.price_label && (
                            <p className="text-xs font-bold text-brand">{course.price_label}</p>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2 pt-3">
                          {isUnlocked ? (
                            <Link
                              href={`/student/course/${course.id}`}
                              className="btn-luxury-primary inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl px-4 text-sm font-bold"
                            >
                              ورود به محیط مطالعه درس
                            </Link>
                          ) : isLoggedIn ? (
                            <>
                              <Link
                                href={`/student/course/${course.id}`}
                                className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-2xl border border-line bg-recessed px-3 text-xs font-bold text-ink motion-safe:transition-colors hover:border-brand/40"
                              >
                                مشاهده سرفصل‌ها
                              </Link>
                              <button
                                type="button"
                                disabled={isPending || isRequested}
                                onClick={() => handleRequestActivation(course.id)}
                                className="btn-luxury-primary inline-flex min-h-[48px] flex-1 items-center justify-center rounded-2xl px-3 text-xs font-bold disabled:opacity-60"
                              >
                                {isRequested ? "درخواست ثبت شده" : "درخواست فعال‌سازی"}
                              </button>
                            </>
                          ) : (
                            <Link
                              href="/auth/register"
                              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-line bg-recessed px-4 text-sm font-bold text-ink motion-safe:transition-colors hover:border-brand/40"
                            >
                              ثبت‌نام برای درخواست فعال‌سازی
                            </Link>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
