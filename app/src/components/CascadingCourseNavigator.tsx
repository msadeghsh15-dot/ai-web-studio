"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Home,
  Layers,
  LogIn,
  RefreshCw,
  Sparkles,
  UserPlus,
} from "lucide-react";

type TreeMajor = { id: string; title: string; hairline_figure: string };
type TreeSemester = { id: string; major_id: string; term_number: number; title: string };
type TreeCourse = { id: string; semester_id: string; title: string; instructor_name: string };

export type DrawerPanelLevel = "root" | "majors" | "terms" | "courses";

interface CascadingCourseNavigatorProps {
  open: boolean;
  initialPanel?: "root" | "majors";
  onNavigate: () => void;
  onPanelMetaChange?: (meta: { title: string; subtitle: string }) => void;
}

/**
 * 4-Panel Directional RTL Cascading Drawer Navigator for Qom University of Medical Sciences:
 * Panel 1 (root): Main Menu with «دانشگاه علوم پزشکی قم» replacing «کاتالوگ»
 * Panel 2 (majors): Select Major (11 majors; active vs «به‌زودی» with icon + aria-disabled)
 * Panel 3 (terms): Select Term (8 terms for OHSE; Term 3 active, others «به‌زودی»)
 * Panel 4 (courses): Select Course + Professor -> Direct link to /student/course/[courseId]
 */
export default function CascadingCourseNavigator({
  open,
  initialPanel = "root",
  onNavigate,
  onPanelMetaChange,
}: CascadingCourseNavigatorProps) {
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [majors, setMajors] = useState<TreeMajor[]>([]);
  const [semesters, setSemesters] = useState<TreeSemester[]>([]);
  const [courses, setCourses] = useState<TreeCourse[]>([]);

  const [panel, setPanel] = useState<DrawerPanelLevel>(initialPanel);
  const [direction, setDirection] = useState<"forward" | "back">("forward");
  const [selectedMajor, setSelectedMajor] = useState<TreeMajor | null>(null);
  const [selectedSemester, setSelectedSemester] = useState<TreeSemester | null>(null);
  const [comingSoonHint, setComingSoonHint] = useState<string | null>(null);

  const loadCatalogTree = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await fetch("/api/catalog/tree", { cache: "no-store" });
      if (!res.ok) {
        throw new Error("SERVER_ERROR");
      }
      const data = await res.json();
      setMajors(data.majors ?? []);
      setSemesters(data.semesters ?? []);
      setCourses(data.courses ?? []);
      setLoaded(true);
    } catch {
      setFetchError("خطا در بارگذاری فهرست رشته‌ها و دروس. لطفاً دوباره تلاش کنید.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Sync panel state whenever drawer opens
  useEffect(() => {
    if (open) {
      setDirection("forward");
      setPanel(initialPanel);
      setSelectedMajor(null);
      setSelectedSemester(null);
      setComingSoonHint(null);
    }
  }, [open, initialPanel]);

  // Fetch catalog tree lazily when user enters majors panel (or drawer opens on majors)
  useEffect(() => {
    if (!open || loaded || loading || fetchError) return;
    if (panel === "root") return;
    void loadCatalogTree();
  }, [open, loaded, loading, fetchError, panel, loadCatalogTree]);

  // Keep SlideDrawer header title & subtitle aligned with active panel
  useEffect(() => {
    if (!onPanelMetaChange) return;
    if (panel === "root") {
      onPanelMetaChange({
        title: "منوی دفتر مطالعه",
        subtitle: "دانشگاه علوم پزشکی قم",
      });
    } else if (panel === "majors") {
      onPanelMetaChange({
        title: "انتخاب رشته",
        subtitle: "دانشگاه علوم پزشکی قم",
      });
    } else if (panel === "terms") {
      onPanelMetaChange({
        title: "انتخاب ترم",
        subtitle: selectedMajor?.title ?? "دانشگاه علوم پزشکی قم",
      });
    } else if (panel === "courses") {
      onPanelMetaChange({
        title: "انتخاب درس",
        subtitle: `${selectedMajor?.title ?? ""} · ${selectedSemester?.title ?? ""}`,
      });
    }
  }, [panel, selectedMajor, selectedSemester, onPanelMetaChange]);

  const majorSemesters = selectedMajor
    ? semesters.filter((s) => s.major_id === selectedMajor.id)
    : [];
  const semesterCourses = selectedSemester
    ? courses.filter((c) => c.semester_id === selectedSemester.id)
    : [];

  const panelAnimClass = direction === "forward" ? "panel-enter-forward" : "panel-enter-back";
  const progressRatio = panel === "majors" ? 0.5 : panel === "terms" ? 0.75 : 1;

  function goForward(nextPanel: DrawerPanelLevel) {
    setDirection("forward");
    setComingSoonHint(null);
    setPanel(nextPanel);
  }

  function goBack() {
    setDirection("back");
    setComingSoonHint(null);
    if (panel === "courses") {
      setSelectedSemester(null);
      setPanel("terms");
    } else if (panel === "terms") {
      setSelectedMajor(null);
      setPanel("majors");
    } else if (panel === "majors") {
      setPanel("root");
    }
  }

  return (
    <div className="space-y-3 overflow-x-clip">
      {/* PANEL 1 of 4: MAIN MENU (with «دانشگاه علوم پزشکی قم» replacing «کاتالوگ») */}
      {panel === "root" && (
        <nav key="panel-root" aria-label="منوی اصلی" className={`${panelAnimClass} space-y-2.5`}>
          <button
            type="button"
            onClick={() => goForward("majors")}
            className="cascade-press group relative flex min-h-[72px] w-full items-center justify-between gap-3 overflow-hidden rounded-2xl border border-gold/65 bg-paper px-4 py-3.5 text-right shadow-sm hover:border-brand/60 hover:bg-recessed"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0E3B2E] text-[#FFFDF7] shadow-sm ring-1 ring-gold/45 dark:bg-[#7FC8A9] dark:text-[#0C120F]">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-extrabold text-ink">
                  دانشگاه علوم پزشکی قم
                </span>
                <span className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-bold text-brand">
                  <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                  انتخاب آبشاری رشته ← ترم ← درس
                </span>
              </span>
            </span>
            <ChevronLeft className="cascade-chevron h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
          </button>

          <div className="space-y-1 pt-2">
            {[
              { href: "/", label: "صفحه اصلی", icon: Home, muted: false },
              { href: "/auth/login", label: "ورود دانشجو", icon: LogIn, muted: false },
              { href: "/auth/register", label: "ساخت حساب دانشجویی", icon: UserPlus, muted: false },
              { href: "/professor/login", label: "ورود اساتید", icon: GraduationCap, muted: true },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  style={{ animationDelay: `${(idx + 1) * 28}ms` }}
                  className={`cascade-item cascade-press flex min-h-[48px] items-center justify-between rounded-2xl px-3.5 text-sm font-bold hover:bg-recessed ${
                    item.muted ? "text-muted hover:text-ink" : "text-ink"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 text-muted" aria-hidden="true" />
                    {item.label}
                  </span>
                  <ChevronLeft className="cascade-chevron h-4 w-4 opacity-50" aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </nav>
      )}

      {/* SUB-PANELS TOP BAR (44px Back Button + Step Progress Rail) */}
      {panel !== "root" && (
        <div className="space-y-2 rounded-2xl border border-gold/45 bg-recessed p-2.5">
          <div className="flex items-center justify-between gap-2 text-xs font-bold">
            <span aria-live="polite" className="flex items-center gap-1.5 text-brand">
              <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {panel === "majors" && "گام ۲ از ۴ · انتخاب رشته"}
              {panel === "terms" && "گام ۳ از ۴ · انتخاب ترم"}
              {panel === "courses" && "گام ۴ از ۴ · انتخاب درس"}
            </span>

            <button
              type="button"
              onClick={goBack}
              className="cascade-press inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-line bg-surface px-3.5 text-xs font-bold text-ink hover:border-brand/40 hover:text-brand"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
              {panel === "majors" && "منوی اصلی"}
              {panel === "terms" && "رشته‌ها"}
              {panel === "courses" && "ترم‌ها"}
            </button>
          </div>

          {/* Animated RTL Progress Rail (transform scaleX only) */}
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
            <div
              className="step-rail-fill h-full w-full rounded-full bg-[#0E3B2E] dark:bg-[#7FC8A9]"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>
        </div>
      )}

      {comingSoonHint && panel !== "root" && (
        <p
          role="status"
          aria-live="polite"
          className="animate-fade-up flex items-center gap-2 rounded-2xl border border-gold/50 bg-recessed px-3.5 py-2.5 text-xs font-bold text-ink"
        >
          <Clock className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
          {comingSoonHint}
        </p>
      )}

      {/* LOADING SKELETON */}
      {panel !== "root" && loading && (
        <div className="space-y-2.5" aria-busy="true">
          <div className="skeleton-block h-14 rounded-2xl" />
          <div className="skeleton-block h-14 rounded-2xl" />
          <div className="skeleton-block h-14 rounded-2xl" />
          <div className="skeleton-block h-14 rounded-2xl" />
        </div>
      )}

      {/* SEPARATE NETWORK/SERVER ERROR STATE WITH RETRY */}
      {panel !== "root" && !loading && fetchError && (
        <div
          role="alert"
          className="space-y-3 rounded-2xl border border-amber/50 bg-paper p-4 text-center"
        >
          <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-ink">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber" aria-hidden="true" />
            {fetchError}
          </p>
          <button
            type="button"
            onClick={() => void loadCatalogTree()}
            className="btn-luxury-primary inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            تلاش دوباره
          </button>
        </div>
      )}

      {/* PANEL 2 of 4: MAJORS */}
      {panel === "majors" && !loading && !fetchError && (
        <div key="panel-majors" className={`${panelAnimClass} space-y-1.5`}>
          {majors.length === 0 ? (
            <p className="rounded-2xl border border-line bg-paper p-3 text-xs text-muted">
              هنوز رشته‌ای منتشر نشده است.
            </p>
          ) : (
            majors.map((major, idx) => {
              const termCount = semesters.filter((s) => s.major_id === major.id).length;
              const isReady = termCount > 0;
              return (
                <button
                  key={major.id}
                  type="button"
                  aria-disabled={!isReady}
                  style={{ animationDelay: `${Math.min(idx, 7) * 28}ms` }}
                  onClick={() => {
                    if (isReady) {
                      setSelectedMajor(major);
                      goForward("terms");
                    } else {
                      setComingSoonHint(`ترم‌ها و دروس رشته «${major.title}» به‌زودی اضافه می‌شوند.`);
                    }
                  }}
                  className={`cascade-item cascade-press flex min-h-[56px] w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-right ${
                    isReady
                      ? "border-gold/60 bg-paper shadow-sm hover:border-brand/55 hover:bg-recessed"
                      : "border-line bg-paper/75 hover:bg-recessed/60"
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
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-progress/40 bg-progress/15 px-2.5 py-1 text-[11px] font-bold text-ink">
                      <CheckCircle2 className="h-3 w-3 text-progress" aria-hidden="true" />
                      فعال
                      <ChevronLeft className="cascade-chevron h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-recessed px-2.5 py-1 text-[11px] font-bold text-ink/80">
                      <Clock className="h-3 w-3 text-muted" aria-hidden="true" />
                      به‌زودی
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}

      {/* PANEL 3 of 4: TERMS */}
      {panel === "terms" && !loading && !fetchError && selectedMajor && (
        <div key={`panel-terms-${selectedMajor.id}`} className={`${panelAnimClass} space-y-1.5`}>
          {majorSemesters.map((sem, idx) => {
            const count = courses.filter((c) => c.semester_id === sem.id).length;
            const isReady = count > 0;
            return (
              <button
                key={sem.id}
                type="button"
                aria-disabled={!isReady}
                style={{ animationDelay: `${Math.min(idx, 7) * 28}ms` }}
                onClick={() => {
                  if (isReady) {
                    setSelectedSemester(sem);
                    goForward("courses");
                  } else {
                    setComingSoonHint(
                      `دروس «${sem.title}» رشته ${selectedMajor.title} به‌زودی اضافه می‌شوند.`
                    );
                  }
                }}
                className={`cascade-item cascade-press flex min-h-[54px] w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-right ${
                  isReady
                    ? "border-gold/60 bg-paper shadow-sm hover:border-brand/55 hover:bg-recessed"
                    : "border-line bg-paper/75 hover:bg-recessed/60"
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
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-progress/40 bg-progress/15 px-2.5 py-1 text-[11px] font-bold text-ink">
                    <CheckCircle2 className="h-3 w-3 text-progress" aria-hidden="true" />
                    فعال
                    <ChevronLeft className="cascade-chevron h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-recessed px-2.5 py-1 text-[11px] font-bold text-ink/80">
                    <Clock className="h-3 w-3 text-muted" aria-hidden="true" />
                    به‌زودی
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* PANEL 4 of 4: COURSES -> Direct Navigation to Course Page (/student/course/[courseId]) */}
      {panel === "courses" && !loading && !fetchError && selectedSemester && (
        <div
          key={`panel-courses-${selectedSemester.id}`}
          className={`${panelAnimClass} space-y-1.5`}
        >
          {semesterCourses.map((course, idx) => (
            <Link
              key={course.id}
              href={`/student/course/${course.id}`}
              onClick={onNavigate}
              style={{ animationDelay: `${Math.min(idx, 7) * 28}ms` }}
              className="cascade-item cascade-press flex min-h-[60px] w-full items-center justify-between gap-2 rounded-2xl border border-line bg-paper px-3.5 py-2.5 text-right hover:border-brand/55 hover:bg-recessed"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-gold/45 bg-recessed text-xs font-extrabold text-brand">
                  {(idx + 1).toLocaleString("fa-IR")}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-ink">{course.title}</p>
                  {course.instructor_name && (
                    <p className="flex items-center gap-1 truncate text-xs font-bold text-brand">
                      <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {course.instructor_name}
                    </p>
                  )}
                </div>
              </div>
              <ChevronLeft className="cascade-chevron h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
