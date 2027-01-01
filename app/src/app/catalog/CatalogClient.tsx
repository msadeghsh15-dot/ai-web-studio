"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Clock, Lock, Unlock } from "lucide-react";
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

function HairlineMajorEmblem({ figure }: { figure: string }) {
  // Minimal Hairline-inspired isometric line emblem per major (no generic Lucide card icons)
  const variant = figure || "terrain";
  return (
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-brand"
    >
      {variant === "compass" ? (
        <>
          <circle cx="16" cy="16" r="12" stroke="currentColor" strokeWidth="1.25" />
          <polygon points="16,7 20,16 16,25 12,16" stroke="currentColor" strokeWidth="1.25" />
        </>
      ) : (
        <>
          <path d="M4 22 L16 28 L28 22 L16 16 Z" stroke="currentColor" strokeWidth="1.25" />
          <path d="M4 16 L16 22 L28 16" stroke="currentColor" strokeWidth="1.25" />
          <path d="M4 10 L16 16 L28 10 L16 4 Z" stroke="currentColor" strokeWidth="1.25" />
        </>
      )}
    </svg>
  );
}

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

  const semesterById = new Map(semesters.map((s) => [s.id, s]));
  const majorById = new Map(majors.map((m) => [m.id, m]));

  const filteredSemesters = semesters.filter(
    (s) => selectedMajorId === "all" || s.major_id === selectedMajorId
  );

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
        <div role="tablist" aria-label="فیلتر رشته تحصیلی" className="flex flex-wrap gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={selectedMajorId === "all"}
            onClick={() => setSelectedMajorId("all")}
            className={`min-h-[44px] rounded-full border px-4 text-xs font-bold ${
              selectedMajorId === "all"
                ? "border-brand bg-brand text-white dark:text-paper"
                : "border-line bg-surface text-muted hover:text-ink"
            }`}
          >
            همه رشته‌ها
          </button>
          {majors.map((m) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={selectedMajorId === m.id}
              onClick={() => setSelectedMajorId(m.id)}
              className={`min-h-[44px] rounded-full border px-4 text-xs font-bold ${
                selectedMajorId === m.id
                  ? "border-brand bg-brand text-white dark:text-paper"
                  : "border-line bg-surface text-muted hover:text-ink"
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
          className="rounded-2xl border border-brand/30 bg-surface p-4 text-sm font-bold text-brand"
        >
          {feedback}
        </p>
      )}

      {courses.length === 0 ? (
        <div className="rounded-3xl border border-line bg-surface p-8 text-center text-sm text-muted">
          هنوز درسی منتشر نشده است. به محض افزودن و تأیید اولین درس در پنل مدیر، اینجا نمایش داده می‌شود.
        </div>
      ) : (
        <div className="space-y-8">
          {filteredSemesters.map((sem) => {
            const semCourses = courses.filter((c) => c.semester_id === sem.id);
            if (semCourses.length === 0) return null;
            const major = majorById.get(sem.major_id);

            return (
              <section key={sem.id} className="space-y-3">
                <div className="flex items-center gap-2">
                  <HairlineMajorEmblem figure={major?.hairline_figure ?? "terrain"} />
                  <div>
                    <p className="text-xs font-bold text-muted">
                      {major?.title ?? "رشته"} ← ترم {sem.term_number}
                    </p>
                    <h2 className="text-lg font-extrabold">{sem.title}</h2>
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
                        className="flex flex-col justify-between rounded-3xl border border-line bg-surface p-5"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-base font-extrabold">{course.title}</h3>
                            {isUnlocked ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/15 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                                <Unlock className="h-3.5 w-3.5" aria-hidden="true" /> فعال تا{" "}
                                {new Date(expiresAt).toLocaleDateString("fa-IR")}
                              </span>
                            ) : isRequested ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-progress/15 px-3 py-1 text-xs font-bold text-progress">
                                <Clock className="h-3.5 w-3.5" aria-hidden="true" /> در انتظار تأیید مدیر
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber/15 px-3 py-1 text-xs font-bold text-amber">
                                <Lock className="h-3.5 w-3.5" aria-hidden="true" /> قفل‌شده
                              </span>
                            )}
                          </div>
                          {course.description && (
                            <p className="text-sm text-muted">{course.description}</p>
                          )}
                          {course.price_label && (
                            <p className="text-xs font-bold text-brand">{course.price_label}</p>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2 pt-3">
                          {isUnlocked ? (
                            <Link
                              href={`/student/course/${course.id}`}
                              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-bold text-white dark:text-paper"
                            >
                              ورود به محیط مطالعه درس
                            </Link>
                          ) : isLoggedIn ? (
                            <>
                              <Link
                                href={`/student/course/${course.id}`}
                                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-line bg-paper px-3 text-xs font-bold text-ink"
                              >
                                مشاهده سرفصل‌ها
                              </Link>
                              <button
                                type="button"
                                disabled={isPending || isRequested}
                                onClick={() => handleRequestActivation(course.id)}
                                className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-brand px-3 text-xs font-bold text-white disabled:opacity-60 dark:text-paper"
                              >
                                {isRequested ? "درخواست ثبت شده" : "درخواست فعال‌سازی"}
                              </button>
                            </>
                          ) : (
                            <Link
                              href="/auth/register"
                              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-line bg-paper px-4 text-sm font-bold text-ink"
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
