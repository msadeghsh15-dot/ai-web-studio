"use client";

import { useId, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronDown,
  ChevronLeft,
  Clock,
  GraduationCap,
  Lock,
  Search,
  Unlock,
  X,
} from "@/components/AppIcon";
import MajorVisualBadge from "@/components/MajorVisualBadge";
import SlideDrawer from "@/components/SlideDrawer";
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
  instructor_name: string;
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
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [pendingSet, setPendingSet] = useState<Set<string>>(new Set(pendingRequestCourseIds));
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const [collapsedSemesters, setCollapsedSemesters] = useState<Set<string>>(new Set());
  const [activeCourse, setActiveCourse] = useState<CatalogCourse | null>(null);
  const courseSheetId = useId();
  const searchInputId = useId();

  const majorById = new Map(majors.map((m) => [m.id, m]));
  const semesterById = new Map(semesters.map((s) => [s.id, s]));

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSemesters = semesters.filter(
    (s) => selectedMajorId === "all" || s.major_id === selectedMajorId
  );

  const visibleSemesterGroups = filteredSemesters
    .map((sem) => ({
      sem,
      semCourses: courses.filter((c) => {
        if (c.semester_id !== sem.id) return false;
        if (!normalizedQuery) return true;
        return (
          c.title.toLowerCase().includes(normalizedQuery) ||
          c.instructor_name.toLowerCase().includes(normalizedQuery)
        );
      }),
    }))
    .filter((group) => group.semCourses.length > 0);

  function toggleSemesterDrawer(semId: string) {
    setCollapsedSemesters((prev) => {
      const next = new Set(prev);
      if (next.has(semId)) {
        next.delete(semId);
      } else {
        next.add(semId);
      }
      return next;
    });
  }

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

  const activeCourseExpiresAt = activeCourse ? activeExpiresByCourse[activeCourse.id] : undefined;
  const activeCourseUnlocked = Boolean(activeCourseExpiresAt);
  const activeCourseRequested = activeCourse ? pendingSet.has(activeCourse.id) : false;
  const activeCourseSem = activeCourse ? semesterById.get(activeCourse.semester_id) : undefined;
  const activeCourseMajor = activeCourseSem ? majorById.get(activeCourseSem.major_id) : undefined;

  return (
    <div className="space-y-5">
      {/* Instant RTL Search by Course Name or Professor (Cue Quizlet/Coursera pattern) */}
      {courses.length > 0 && (
        <div className="animate-fade-up">
          <label htmlFor={searchInputId} className="sr-only">
            جست‌وجو در نام درس یا نام استاد
          </label>
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute right-4 h-4 w-4 text-muted"
              aria-hidden="true"
            />
            <input
              id={searchInputId}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جست‌وجو با نام درس یا نام استاد (مثلاً: خندان، آناتومی، سیالات)..."
              className="min-h-[48px] w-full rounded-2xl border border-line bg-surface pl-12 pr-11 text-sm text-ink placeholder:text-muted focus:border-brand"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="پاک کردن جست‌وجو"
                className="absolute left-2 inline-flex h-9 w-9 items-center justify-center rounded-xl text-muted hover:bg-recessed hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {majors.length > 1 && (
        <div
          role="group"
          aria-label="فیلتر رشته تحصیلی"
          className="animate-fade-up flex flex-wrap gap-2"
        >
          <button
            type="button"
            aria-pressed={selectedMajorId === "all"}
            onClick={() => setSelectedMajorId("all")}
            className={`min-h-[44px] rounded-full border px-4 text-xs font-bold motion-safe:transition-colors ${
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
              className={`min-h-[44px] rounded-full border px-4 text-xs font-bold motion-safe:transition-colors ${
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
              {normalizedQuery
                ? `درسی با عبارت «${searchQuery.trim()}» پیدا نشد`
                : courses.length === 0
                  ? "فهرست دروس این ترم در حال آماده‌سازی است"
                  : "برای این رشته هنوز درسی منتشر نشده است"}
            </h2>
            <p className="text-sm leading-7 text-muted">
              {normalizedQuery
                ? "می‌توانید جست‌وجو را پاک کنید تا همه دروس ترم نمایش داده شوند."
                : courses.length === 0
                  ? "به‌زودی درس‌های دانشگاه علوم پزشکی همراه با نام استاد، جزوه، فلش‌کارت و آزمون استاندارد در این کتابخانه قرار می‌گیرند."
                  : "می‌توانید فیلتر را روی «همه رشته‌ها» بگذارید تا سایر درس‌های منتشرشده را ببینید."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {normalizedQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="btn-luxury-primary inline-flex min-h-[48px] items-center rounded-2xl px-6 text-sm font-bold"
              >
                نمایش همه دروس
              </button>
            ) : selectedMajorId !== "all" ? (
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
        <div className="space-y-4">
          {visibleSemesterGroups.map(({ sem, semCourses }, groupIdx) => {
            const major = majorById.get(sem.major_id);
            const isOpen = !collapsedSemesters.has(sem.id);
            const staggerClass =
              groupIdx === 0 ? "stagger-1" : groupIdx === 1 ? "stagger-2" : "stagger-3";

            return (
              <section
                key={sem.id}
                className={`animate-fade-up ${staggerClass} luxury-card-soft overflow-hidden rounded-[1.75rem]`}
              >
                {/* Collapsible Semester Accordion Drawer Header */}
                <button
                  type="button"
                  onClick={() => toggleSemesterDrawer(sem.id)}
                  aria-expanded={isOpen}
                  className="flex min-h-[68px] w-full items-center justify-between gap-3 px-4 py-3.5 text-right transition-colors hover:bg-recessed/60 sm:px-6"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <MajorVisualBadge figure={major?.hairline_figure} size={44} />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-muted">
                        {major?.title ?? "رشته"} ← ترم {sem.term_number.toLocaleString("fa-IR")}
                      </p>
                      <h2 className="truncate text-base font-extrabold text-ink sm:text-lg">
                        {sem.title}
                      </h2>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full border border-gold/45 bg-recessed px-2.5 py-1 text-xs font-bold text-brand">
                      {semCourses.length.toLocaleString("fa-IR")} درس
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 text-muted transition-transform duration-200 ${
                        isOpen ? "rotate-180" : "rotate-0"
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>

                {/* Compact Mobile-Friendly Course List Rows (tap opens Bottom Sheet Drawer) */}
                {isOpen && (
                  <div className="divide-y divide-line/80 border-t border-line px-3 py-2 sm:grid sm:grid-cols-2 sm:gap-3 sm:divide-y-0 sm:p-5">
                    {semCourses.map((course, idx) => {
                      const expiresAt = activeExpiresByCourse[course.id];
                      const isUnlocked = Boolean(expiresAt);
                      const isRequested = pendingSet.has(course.id);
                      const isCourseSelected = activeCourse?.id === course.id;

                      return (
                        <button
                          key={course.id}
                          type="button"
                          onClick={() => setActiveCourse(course)}
                          aria-expanded={isCourseSelected}
                          aria-controls={courseSheetId}
                          className="card-interactive flex min-h-[68px] w-full items-center justify-between gap-3 rounded-2xl px-3 py-3 text-right transition-colors hover:bg-recessed/70 sm:border sm:border-line sm:bg-paper/60 sm:p-4"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/40 bg-recessed text-xs font-extrabold text-brand">
                              {(idx + 1).toLocaleString("fa-IR")}
                            </span>
                            <div className="min-w-0">
                              <h3 className="truncate text-sm font-extrabold text-ink sm:text-base">
                                {course.title}
                              </h3>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                {course.instructor_name && (
                                  <span className="inline-flex items-center gap-1 text-xs font-bold text-brand">
                                    <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    {course.instructor_name}
                                  </span>
                                )}
                                {isUnlocked ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-progress">
                                    <Unlock className="h-3 w-3" aria-hidden="true" /> فعال
                                  </span>
                                ) : isRequested ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand">
                                    <Clock className="h-3 w-3" aria-hidden="true" /> در انتظار تأیید
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-muted">
                                    <Lock className="h-3 w-3" aria-hidden="true" /> قفل‌شده
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <ChevronLeft
                            className="h-5 w-5 shrink-0 text-muted"
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Course Detail Bottom-Sheet Drawer (One-Thumb Mobile UX) */}
      <SlideDrawer
        id={courseSheetId}
        open={Boolean(activeCourse)}
        onClose={() => setActiveCourse(null)}
        title={activeCourse?.title ?? ""}
        subtitle={
          activeCourseSem
            ? `${activeCourseMajor?.title ?? "دانشگاه علوم پزشکی"} ← ترم ${activeCourseSem.term_number.toLocaleString("fa-IR")}`
            : undefined
        }
        side="bottom"
      >
        {activeCourse && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {activeCourse.instructor_name && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-recessed px-3 py-1 text-xs font-extrabold text-brand">
                  <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                  {activeCourse.instructor_name}
                </span>
              )}

              {activeCourseUnlocked && activeCourseExpiresAt ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-progress/15 px-3 py-1 text-xs font-bold text-progress">
                  <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                  فعال تا {new Date(activeCourseExpiresAt).toLocaleDateString("fa-IR")}
                </span>
              ) : activeCourseRequested ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/45 bg-recessed px-3 py-1 text-xs font-bold text-ink">
                  <Clock className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  در انتظار تأیید فعال‌سازی
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-recessed px-3 py-1 text-xs font-bold text-muted">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  قفل‌شده
                </span>
              )}

              {activeCourse.price_label && (
                <span className="rounded-full border border-gold/40 bg-paper px-3 py-1 text-xs font-bold text-brand">
                  {activeCourse.price_label}
                </span>
              )}
            </div>

            {activeCourse.description && (
              <p className="text-sm leading-7 text-muted">{activeCourse.description}</p>
            )}

            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
              {activeCourseUnlocked ? (
                <Link
                  href={`/student/course/${activeCourse.id}`}
                  className="btn-luxury-primary inline-flex min-h-[52px] w-full items-center justify-center rounded-2xl px-5 text-sm font-bold"
                >
                  ورود به محیط مطالعه درس
                </Link>
              ) : isLoggedIn ? (
                <>
                  <button
                    type="button"
                    disabled={isPending || activeCourseRequested}
                    onClick={() => handleRequestActivation(activeCourse.id)}
                    className="btn-luxury-primary inline-flex min-h-[52px] flex-1 items-center justify-center rounded-2xl px-5 text-sm font-bold disabled:opacity-60"
                  >
                    {activeCourseRequested ? "درخواست ثبت شده" : "درخواست فعال‌سازی درس"}
                  </button>
                  <Link
                    href={`/student/course/${activeCourse.id}`}
                    className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-2xl border border-line bg-recessed px-4 text-sm font-bold text-ink transition-colors hover:border-brand/40"
                  >
                    مشاهده سرفصل‌ها
                  </Link>
                </>
              ) : (
                <Link
                  href="/auth/register"
                  className="btn-luxury-primary inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold"
                >
                  ثبت‌نام برای درخواست فعال‌سازی
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        )}
      </SlideDrawer>
    </div>
  );
}
