"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  GraduationCap,
  Home,
  LogIn,
  RefreshCw,
  Settings2,
  ShieldCheck,
  UserPlus,
  Users,
} from "@/components/AppIcon";

type TreeMajor = { id: string; title: string; hairline_figure: string };
type TreeSemester = { id: string; major_id: string; term_number: number; title: string };
type TreeCourse = { id: string; semester_id: string; title: string; instructor_name: string };

export type DrawerPanelLevel = "root" | "majors" | "terms" | "courses" | "admin";

interface CascadingCourseNavigatorProps {
  open: boolean;
  initialPanel?: "root" | "majors";
  onNavigate: () => void;
  onPanelMetaChange?: (meta: { title: string; subtitle: string }) => void;
}

function getMajorThumb(figure: string): string {
  if (figure === "science") return "/media/majors/science.webp";
  if (figure === "terrain") return "/media/majors/terrain.webp";
  if (figure === "engineering") return "/media/majors/engineering.webp";
  return "/media/majors/medical.webp";
}

/**
 * Directional RTL Cascading Drawer Navigator:
 * Panel 1 (root): Editorial photo banner for «دانشگاه علوم پزشکی قم» + Admin-only «پنل مدیریت» + clean nav links
 * Panel 2 (majors): Medical Sciences majors with real WebP artwork & clear active/soon state
 * Panel 3 (terms): Architectural term rows for active major
 * Panel 4 (courses): Courses with professor names -> direct link to /student/course/[courseId]
 * Panel Admin (admin-only): Cascading 3-section Admin Panel -> دانشجو (/admin/students), استاد (/admin/professors), مدیریت سایت (/admin/site)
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

  const [authState, setAuthState] = useState<{
    checked: boolean;
    authenticated: boolean;
    role: string | null;
    email: string | null;
  }>({ checked: false, authenticated: false, role: null, email: null });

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

  // Check current user role when drawer opens so «پنل مدیریت» appears strictly for admins
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    async function fetchMe() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store", credentials: "same-origin" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          setAuthState({
            checked: true,
            authenticated: Boolean(data.authenticated),
            role: data.role ?? null,
            email: data.email ?? null,
          });
        }
      } catch {
        // Silent fail — default to non-admin
      }
    }
    void fetchMe();
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setDirection("forward");
      setPanel(initialPanel);
      setSelectedMajor(null);
      setSelectedSemester(null);
      setComingSoonHint(null);
    }
  }, [open, initialPanel]);

  useEffect(() => {
    if (!open || loaded || loading || fetchError) return;
    if (panel === "root" || panel === "admin") return;
    void loadCatalogTree();
  }, [open, loaded, loading, fetchError, panel, loadCatalogTree]);

  useEffect(() => {
    if (!onPanelMetaChange) return;
    if (panel === "root") {
      onPanelMetaChange({
        title: "منوی دفتر مطالعه",
        subtitle: "دانشگاه علوم پزشکی قم",
      });
    } else if (panel === "admin") {
      onPanelMetaChange({
        title: "پنل مدیریت",
        subtitle: "دانشجو · استاد · مدیریت سایت",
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
  const isAdmin = authState.authenticated && authState.role === "admin";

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
    } else if (panel === "majors" || panel === "admin") {
      setPanel("root");
    }
  }

  return (
    <div className="space-y-3 overflow-x-clip">
      {/* PANEL 1: EDITORIAL PHOTOGRAPHIC MAIN MENU */}
      {panel === "root" && (
        <nav key="panel-root" aria-label="منوی اصلی" className={`${panelAnimClass} space-y-3.5`}>
          <button
            type="button"
            onClick={() => goForward("majors")}
            className="cascade-press group relative block w-full overflow-hidden rounded-[1.5rem] border border-gold/55 bg-[#0C120F] text-right shadow-md"
          >
            <div className="relative h-36 w-full overflow-hidden">
              <img
                src="/media/qums-banner.webp"
                alt="کتابخانه دانشگاه علوم پزشکی قم"
                width={800}
                height={450}
                className="media-zoom h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0C120F]/95 via-[#0C120F]/45 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                <div className="min-w-0">
                  <span className="block truncate text-base font-extrabold text-[#FFFDF7]">
                    دانشگاه علوم پزشکی قم
                  </span>
                  <span className="mt-0.5 block truncate text-xs font-bold text-[#D9B36A]">
                    ورود به پنل رشته ← ترم ← درس
                  </span>
                </div>
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D9B36A]/55 bg-[#0C120F]/65 text-[#FFFDF7] backdrop-blur-sm">
                  <ChevronLeft className="cascade-chevron h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </div>
          </button>

          {/* ADMIN-ONLY CASCADING ENTRY: «پنل مدیریت» */}
          {isAdmin && (
            <button
              type="button"
              onClick={() => goForward("admin")}
              className="cascade-item cascade-press group flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[1.35rem] border border-gold/70 bg-[#0E3B2E] px-4 py-3 text-right text-[#FFFDF7] shadow-md transition-colors hover:bg-[#134c3c]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#D9B36A]/55 bg-[#0C120F]/40 text-[#D9B36A]">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold">پنل مدیریت</span>
                    <span className="rounded-full border border-[#D9B36A]/55 bg-[#D9B36A]/15 px-2 py-0.5 text-[10px] font-bold text-[#D9B36A]">
                      ادمین
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-[#FFFDF7]/75">
                    دانشجو · استاد · مدیریت سایت
                  </p>
                </div>
              </div>
              <ChevronLeft
                className="cascade-chevron h-4 w-4 shrink-0 text-[#D9B36A]"
                aria-hidden="true"
              />
            </button>
          )}

          <div className="divide-y divide-line/60 overflow-hidden rounded-2xl border border-line bg-paper">
            {[
              { href: "/", label: "صفحه اصلی", icon: Home, muted: false },
              ...(!authState.authenticated
                ? [
                    { href: "/auth/login", label: "ورود دانشجو", icon: LogIn, muted: false },
                    { href: "/auth/register", label: "ساخت حساب دانشجویی", icon: UserPlus, muted: false },
                    { href: "/professor/login", label: "ورود اساتید", icon: GraduationCap, muted: true },
                  ]
                : authState.role === "professor"
                  ? [{ href: "/professor", label: "پنل اساتید", icon: GraduationCap, muted: false }]
                  : []),
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  style={{ animationDelay: `${(idx + 1) * 28}ms` }}
                  className={`cascade-item cascade-press flex min-h-[50px] items-center justify-between px-4 text-sm font-bold hover:bg-recessed ${
                    item.muted ? "text-muted hover:text-ink" : "text-ink"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 opacity-70" aria-hidden="true" />
                    {item.label}
                  </span>
                  <ChevronLeft className="cascade-chevron h-4 w-4 opacity-45" aria-hidden="true" />
                </Link>
              );
            })}
          </div>

          {authState.authenticated && authState.email && (
            <div className="rounded-2xl border border-line bg-recessed/70 px-3.5 py-2.5 text-xs text-muted">
              <span className="font-bold text-ink">حساب فعال: </span>
              <span dir="ltr" className="inline-block font-mono text-[11px]">
                {authState.email}
              </span>
            </div>
          )}
        </nav>
      )}

      {/* ADMIN CASCADING SUB-PANEL: 3 DEDICATED MANAGEMENT SECTIONS */}
      {panel === "admin" && isAdmin && (
        <div key="panel-admin" className={`${panelAnimClass} space-y-3`}>
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-gold/45 bg-recessed px-3 py-2 text-xs font-bold">
            <span className="flex items-center gap-1.5 text-brand">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              بخش‌های پنل مدیریت
            </span>
            <button
              type="button"
              onClick={goBack}
              className="cascade-press inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-line bg-surface px-3.5 text-xs font-bold text-ink hover:border-brand/45 hover:text-brand"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
              منوی اصلی
            </button>
          </div>

          <div className="space-y-2.5">
            {[
              {
                href: "/admin/students",
                title: "دانشجو",
                desc: "اطلاعات کامل دانشجویان، اشتراک‌ها، درخواست‌ها، مدت فعالیت و نظارت امنیتی",
                icon: Users,
              },
              {
                href: "/admin/professors",
                title: "استاد",
                desc: "مدیریت اساتید، تأیید دروس پیشنهادی و کدهای دعوت",
                icon: GraduationCap,
              },
              {
                href: "/admin/site",
                title: "مدیریت سایت",
                desc: "آپلود مستقیم جزوات PDF، مدیریت منابع و ساختار دروس",
                icon: Settings2,
              },
            ].map((section, idx) => {
              const Icon = section.icon;
              return (
                <Link
                  key={section.href}
                  href={section.href}
                  onClick={onNavigate}
                  style={{ animationDelay: `${idx * 35}ms` }}
                  className="cascade-item cascade-press flex min-h-[76px] w-full items-center justify-between gap-3 rounded-2xl border border-gold/55 border-r-4 border-r-[#0E3B2E] bg-paper px-4 py-3 text-right shadow-sm hover:border-brand/60 hover:bg-recessed dark:border-r-[#7FC8A9]"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-gold/45 bg-recessed text-brand">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-ink">{section.title}</p>
                      <p className="mt-0.5 text-[11px] leading-5 text-muted">{section.desc}</p>
                    </div>
                  </div>
                  <ChevronLeft
                    className="cascade-chevron h-4 w-4 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-PANELS TOP BAR (44px Back Button + RTL Step Progress Rail) */}
      {panel !== "root" && panel !== "admin" && (
        <div className="space-y-2 rounded-2xl border border-gold/40 bg-recessed p-2.5">
          <div className="flex items-center justify-between gap-2 text-xs font-bold">
            <span aria-live="polite" className="px-1 text-brand">
              {panel === "majors" && "گام ۲ از ۴ · انتخاب رشته"}
              {panel === "terms" && "گام ۳ از ۴ · انتخاب ترم"}
              {panel === "courses" && "گام ۴ از ۴ · انتخاب درس"}
            </span>

            <button
              type="button"
              onClick={goBack}
              className="cascade-press inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-line bg-surface px-3.5 text-xs font-bold text-ink hover:border-brand/45 hover:text-brand"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
              {panel === "majors" && "منوی اصلی"}
              {panel === "terms" && "رشته‌ها"}
              {panel === "courses" && "ترم‌ها"}
            </button>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
            <div
              className="step-rail-fill h-full w-full rounded-full bg-[#0E3B2E] dark:bg-[#7FC8A9]"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>

          {/* Clickable Cascading Breadcrumb Chips for 1-Tap Jump */}
          <div className="flex flex-wrap items-center gap-1 pt-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => {
                setDirection("back");
                setSelectedMajor(null);
                setSelectedSemester(null);
                setComingSoonHint(null);
                setPanel("majors");
              }}
              className={`rounded-lg px-2 py-0.5 transition-colors ${
                panel === "majors"
                  ? "bg-surface text-brand"
                  : "text-muted hover:bg-surface hover:text-ink"
              }`}
            >
              علوم پزشکی قم
            </button>
            {selectedMajor && (
              <>
                <span className="text-muted/60">‹</span>
                <button
                  type="button"
                  onClick={() => {
                    setDirection("back");
                    setSelectedSemester(null);
                    setComingSoonHint(null);
                    setPanel("terms");
                  }}
                  className={`max-w-[140px] truncate rounded-lg px-2 py-0.5 transition-colors ${
                    panel === "terms"
                      ? "bg-surface text-brand"
                      : "text-muted hover:bg-surface hover:text-ink"
                  }`}
                >
                  {selectedMajor.title}
                </button>
              </>
            )}
            {selectedSemester && (
              <>
                <span className="text-muted/60">‹</span>
                <span className="rounded-lg bg-surface px-2 py-0.5 text-brand">
                  {selectedSemester.title}
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {comingSoonHint && panel !== "root" && panel !== "admin" && (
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
      {panel !== "root" && panel !== "admin" && loading && (
        <div className="space-y-2.5" aria-busy="true">
          <div className="skeleton-block h-16 rounded-2xl" />
          <div className="skeleton-block h-14 rounded-2xl" />
          <div className="skeleton-block h-14 rounded-2xl" />
          <div className="skeleton-block h-14 rounded-2xl" />
        </div>
      )}

      {/* SEPARATE NETWORK/SERVER ERROR STATE WITH RETRY */}
      {panel !== "root" && panel !== "admin" && !loading && fetchError && (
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

      {/* PANEL 2: MAJORS WITH REAL EDITORIAL ARTWORK */}
      {panel === "majors" && !loading && !fetchError && (
        <div key="panel-majors" className={`${panelAnimClass} space-y-2`}>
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
                  className={`cascade-item cascade-press group flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border px-3 py-2.5 text-right ${
                    isReady
                      ? "border-gold/65 bg-paper shadow-sm hover:border-brand/60 hover:bg-recessed"
                      : "border-line/85 bg-paper/75 hover:bg-recessed/55"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={getMajorThumb(major.hairline_figure)}
                      alt=""
                      width={44}
                      height={44}
                      loading="lazy"
                      className={`h-11 w-11 shrink-0 rounded-xl border border-line object-cover ${
                        isReady ? "ring-1 ring-gold/45" : "opacity-65 grayscale-[35%]"
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-ink">{major.title}</p>
                      <p className="text-[11px] text-muted">
                        {isReady
                          ? `${termCount.toLocaleString("fa-IR")} ترم تعریف‌شده`
                          : "به‌زودی اضافه می‌شود"}
                      </p>
                    </div>
                  </div>
                  {isReady ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-progress/40 bg-progress/15 px-2.5 py-1 text-[11px] font-bold text-ink">
                      <CheckCircle2 className="h-3 w-3 text-progress" aria-hidden="true" />
                      فعال
                      <ChevronLeft className="cascade-chevron h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-recessed px-2.5 py-1 text-[11px] font-bold text-ink/75">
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

      {/* PANEL 3: TERMS */}
      {panel === "terms" && !loading && !fetchError && selectedMajor && (
        <div key={`panel-terms-${selectedMajor.id}`} className={`${panelAnimClass} space-y-2`}>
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
                className={`cascade-item cascade-press flex min-h-[58px] w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-right ${
                  isReady
                    ? "border-gold/65 bg-paper shadow-sm hover:border-brand/60 hover:bg-recessed"
                    : "border-line/85 bg-paper/75 hover:bg-recessed/55"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                      isReady
                        ? "bg-[#0E3B2E] text-[#FFFDF7] ring-1 ring-gold/45 dark:bg-[#7FC8A9] dark:text-[#0C120F]"
                        : "border border-line bg-recessed text-muted"
                    }`}
                  >
                    {sem.term_number.toLocaleString("fa-IR")}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-ink">{sem.title}</p>
                    <p className="text-[11px] text-muted">
                      {isReady
                        ? `${count.toLocaleString("fa-IR")} درس فعال با نام استاد`
                        : "به‌زودی اضافه می‌شود"}
                    </p>
                  </div>
                </div>
                {isReady ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-progress/40 bg-progress/15 px-2.5 py-1 text-[11px] font-bold text-ink">
                    <CheckCircle2 className="h-3 w-3 text-progress" aria-hidden="true" />
                    فعال
                    <ChevronLeft className="cascade-chevron h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line bg-recessed px-2.5 py-1 text-[11px] font-bold text-ink/75">
                    <Clock className="h-3 w-3 text-muted" aria-hidden="true" />
                    به‌زودی
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* PANEL 4: COURSES */}
      {panel === "courses" && !loading && !fetchError && selectedSemester && (
        <div
          key={`panel-courses-${selectedSemester.id}`}
          className={`${panelAnimClass} space-y-2`}
        >
          {semesterCourses.map((course, idx) => (
            <Link
              key={course.id}
              href={`/student/course/${course.id}`}
              onClick={onNavigate}
              style={{ animationDelay: `${Math.min(idx, 7) * 28}ms` }}
              className="cascade-item cascade-press flex min-h-[64px] w-full items-center justify-between gap-2.5 rounded-2xl border border-line border-r-4 border-r-[#0E3B2E] bg-paper px-3.5 py-2.5 text-right shadow-sm hover:border-brand/55 hover:bg-recessed dark:border-r-[#7FC8A9]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-gold/45 bg-recessed text-xs font-extrabold text-brand">
                  {(idx + 1).toLocaleString("fa-IR")}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-ink">{course.title}</p>
                  {course.instructor_name && (
                    <p className="mt-0.5 truncate text-xs font-bold text-brand">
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
