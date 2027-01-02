"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookMarked,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Flame,
  GraduationCap,
  Layers,
  Sparkles,
} from "lucide-react";

type TreeMajor = { id: string; title: string; hairline_figure: string };
type TreeSemester = { id: string; major_id: string; term_number: number; title: string };
type TreeCourse = { id: string; semester_id: string; title: string; instructor_name: string };

interface CascadingCourseNavigatorProps {
  open: boolean;
  onNavigate: () => void;
}

/**
 * 3-Step Cascading Sliding Drawer Navigator:
 * Step 1: Select Major (11 Medical Sciences majors; active vs "به‌زودی")
 * Step 2: Select Term (8 terms for OHSE; Term 3 active with 9 courses, others "به‌زودی")
 * Step 3: Select Course + Professor -> 3 dedicated sections (جزوات / مرور و یادگیری / شب امتحان)
 */
export default function CascadingCourseNavigator({
  open,
  onNavigate,
}: CascadingCourseNavigatorProps) {
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [majors, setMajors] = useState<TreeMajor[]>([]);
  const [semesters, setSemesters] = useState<TreeSemester[]>([]);
  const [courses, setCourses] = useState<TreeCourse[]>([]);

  const [selectedMajor, setSelectedMajor] = useState<TreeMajor | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<TreeSemester | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<TreeCourse | null>(null);
  const [comingSoonHint, setComingSoonHint] = useState<string | null>(null);

  useEffect(() => {
    if (!open || loaded) return;
    let cancelled = false;
    setLoading(true);
    fetch("/api/catalog/tree")
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setMajors(data.majors ?? []);
        setSemesters(data.semesters ?? []);
        setCourses(data.courses ?? []);
        setLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setLoaded(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, loaded]);

  const majorSemesters = selectedMajor
    ? semesters.filter((s) => s.major_id === selectedMajor.id)
    : [];
  const semesterCourses = selectedSemester
    ? courses.filter((c) => c.semester_id === selectedSemester.id)
    : [];

  const step = selectedCourse ? 4 : selectedSemester ? 3 : selectedMajor ? 2 : 1;

  if (loading) {
    return (
      <div className="space-y-2.5" aria-busy="true">
        <div className="skeleton-block h-12 rounded-2xl" />
        <div className="skeleton-block h-12 rounded-2xl" />
        <div className="skeleton-block h-12 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Breadcrumb / Step Progress */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-gold/40 bg-recessed px-3 py-2 text-xs font-bold">
        <span className="flex items-center gap-1.5 text-brand">
          <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {step === 1 && "گام ۱ از ۳: انتخاب رشته"}
          {step === 2 && "گام ۲ از ۳: انتخاب ترم"}
          {step === 3 && "گام ۳ از ۳: انتخاب درس"}
          {step === 4 && "بخش‌های مطالعه درس"}
        </span>

        {step > 1 && (
          <button
            type="button"
            onClick={() => {
              setComingSoonHint(null);
              if (step === 4) setSelectedCourse(null);
              else if (step === 3) setSelectedSemester(null);
              else if (step === 2) setSelectedMajor(null);
            }}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-xl bg-surface px-2.5 text-[11px] font-bold text-ink hover:text-brand"
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            بازگشت
          </button>
        )}
      </div>

      {comingSoonHint && (
        <p
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-2xl border border-gold/45 bg-recessed px-3 py-2 text-xs font-bold text-ink"
        >
          <Clock className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
          {comingSoonHint}
        </p>
      )}

      {/* STEP 1: Select Major */}
      {step === 1 && (
        <div className="space-y-1.5">
          {majors.length === 0 ? (
            <p className="rounded-2xl border border-line bg-paper p-3 text-xs text-muted">
              هنوز رشته‌ای منتشر نشده است.
            </p>
          ) : (
            majors.map((major) => {
              const termCount = semesters.filter((s) => s.major_id === major.id).length;
              const isReady = termCount > 0;
              return (
                <button
                  key={major.id}
                  type="button"
                  onClick={() => {
                    if (isReady) {
                      setComingSoonHint(null);
                      setSelectedMajor(major);
                    } else {
                      setComingSoonHint(`ترم‌ها و دروس رشته «${major.title}» به‌زودی اضافه می‌شوند.`);
                    }
                  }}
                  className={`flex min-h-[52px] w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-right transition-colors ${
                    isReady
                      ? "border-gold/55 bg-paper hover:border-brand/50 hover:bg-recessed"
                      : "border-line/80 bg-paper/60 opacity-85 hover:bg-recessed/60"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-ink">{major.title}</p>
                    <p className="text-[11px] text-muted">
                      {isReady
                        ? `${termCount.toLocaleString("fa-IR")} ترم تعریف‌شده`
                        : "به‌زودی اضافه می‌شود"}
                    </p>
                  </div>
                  {isReady ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-progress/15 px-2.5 py-0.5 text-[11px] font-bold text-progress">
                      فعال
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full border border-line bg-recessed px-2.5 py-0.5 text-[11px] font-bold text-muted">
                      به‌زودی
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}

      {/* STEP 2: Select Term (8 Terms for OHSE; Term 3 active, others "به‌زودی") */}
      {step === 2 && selectedMajor && (
        <div className="space-y-1.5">
          <p className="px-1 text-xs font-bold text-muted">{selectedMajor.title}</p>
          {majorSemesters.map((sem) => {
            const count = courses.filter((c) => c.semester_id === sem.id).length;
            const isReady = count > 0;
            return (
              <button
                key={sem.id}
                type="button"
                onClick={() => {
                  if (isReady) {
                    setComingSoonHint(null);
                    setSelectedSemester(sem);
                  } else {
                    setComingSoonHint(
                      `دروس «${sem.title}» رشته ${selectedMajor.title} به‌زودی اضافه می‌شوند.`
                    );
                  }
                }}
                className={`flex min-h-[50px] w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-right transition-colors ${
                  isReady
                    ? "border-gold/55 bg-paper hover:border-brand/50 hover:bg-recessed"
                    : "border-line/80 bg-paper/60 opacity-85 hover:bg-recessed/60"
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-ink">
                    {sem.title} (ترم {sem.term_number.toLocaleString("fa-IR")})
                  </p>
                  <p className="text-[11px] text-muted">
                    {isReady
                      ? `${count.toLocaleString("fa-IR")} درس فعال`
                      : "به‌زودی اضافه می‌شود"}
                  </p>
                </div>
                {isReady ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-progress/15 px-2.5 py-0.5 text-[11px] font-bold text-progress">
                    فعال
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-line bg-recessed px-2.5 py-0.5 text-[11px] font-bold text-muted">
                    به‌زودی
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* STEP 3: Select Course + Professor */}
      {step === 3 && selectedSemester && (
        <div className="space-y-1.5">
          <p className="px-1 text-xs font-bold text-muted">
            {selectedMajor?.title} ← {selectedSemester.title}
          </p>
          {semesterCourses.map((course, idx) => (
            <button
              key={course.id}
              type="button"
              onClick={() => setSelectedCourse(course)}
              className="flex min-h-[54px] w-full items-center justify-between gap-2 rounded-2xl border border-line bg-paper px-3 py-2 text-right transition-colors hover:border-brand/45 hover:bg-recessed"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-gold/40 bg-recessed text-[11px] font-extrabold text-brand">
                  {(idx + 1).toLocaleString("fa-IR")}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-ink">{course.title}</p>
                  {course.instructor_name && (
                    <p className="flex items-center gap-1 truncate text-[11px] font-bold text-brand">
                      <GraduationCap className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {course.instructor_name}
                    </p>
                  )}
                </div>
              </div>
              <ChevronLeft className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}

      {/* STEP 4: 3 Dedicated Course Sections */}
      {step === 4 && selectedCourse && (
        <div className="space-y-2.5">
          <div className="rounded-2xl border border-gold/45 bg-paper p-3">
            <p className="text-sm font-extrabold text-ink">{selectedCourse.title}</p>
            {selectedCourse.instructor_name && (
              <p className="mt-0.5 flex items-center gap-1 text-xs font-bold text-brand">
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                {selectedCourse.instructor_name}
              </p>
            )}
          </div>

          <Link
            href={`/student/course/${selectedCourse.id}/notes`}
            onClick={onNavigate}
            className="flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-3.5 py-2.5 transition-colors hover:border-brand/45 hover:bg-recessed"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-recessed text-brand">
                <FileText className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-ink">جزوات (۳ نوع)</p>
                <p className="text-[11px] text-muted">استاد · دست‌نویس دانشجو · جزوه AI</p>
              </div>
            </div>
            <ChevronLeft className="h-4 w-4 text-muted" aria-hidden="true" />
          </Link>

          <Link
            href={`/student/course/${selectedCourse.id}/learn`}
            onClick={onNavigate}
            className="flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-3.5 py-2.5 transition-colors hover:border-brand/45 hover:bg-recessed"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-recessed text-progress">
                <BookMarked className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-ink">مرور و یادگیری</p>
                <p className="text-[11px] text-muted">درس‌نامه، فلش‌کارت SM-2، تمرین ۸گانه</p>
              </div>
            </div>
            <ChevronLeft className="h-4 w-4 text-muted" aria-hidden="true" />
          </Link>

          <Link
            href={`/student/course/${selectedCourse.id}/exam-night`}
            onClick={onNavigate}
            className="flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-3.5 py-2.5 transition-colors hover:border-brand/45 hover:bg-recessed"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-recessed text-amber">
                <Flame className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-ink">شب امتحان</p>
                <p className="text-[11px] text-muted">خلاصه طلایی، دام‌های امتحانی، مرور سریع</p>
              </div>
            </div>
            <ChevronLeft className="h-4 w-4 text-muted" aria-hidden="true" />
          </Link>

          <Link
            href={`/student/course/${selectedCourse.id}`}
            onClick={onNavigate}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-brand hover:underline"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            نمای کلی درس
            <Sparkles className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}
