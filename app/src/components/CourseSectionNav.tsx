import Link from "next/link";
import { BookMarked, ChevronRight, FileText, Flame, GraduationCap } from "@/components/AppIcon";
import CourseActivityBeacon from "@/components/CourseActivityBeacon";

interface CourseSectionNavProps {
  courseId: string;
  courseTitle: string;
  instructorName?: string;
  activeTab: "notes" | "learn" | "exam-night";
}

export default function CourseSectionNav({
  courseId,
  courseTitle,
  instructorName,
  activeTab,
}: CourseSectionNavProps) {
  const tabs = [
    {
      key: "notes" as const,
      href: `/student/course/${courseId}/notes`,
      label: "جزوات",
      icon: FileText,
    },
    {
      key: "learn" as const,
      href: `/student/course/${courseId}/learn`,
      label: "مرور و یادگیری",
      icon: BookMarked,
    },
    {
      key: "exam-night" as const,
      href: `/student/course/${courseId}/exam-night`,
      label: "شب امتحان",
      icon: Flame,
    },
  ];

  const activeIndex = Math.max(
    0,
    tabs.findIndex((t) => t.key === activeTab)
  );

  return (
    <header className="luxury-panel rounded-[1.75rem] p-4 sm:p-6">
      <CourseActivityBeacon courseId={courseId} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-extrabold text-ink sm:text-2xl">{courseTitle}</h1>
          {instructorName && (
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-brand sm:text-sm">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              {instructorName}
            </p>
          )}
        </div>
        <Link
          href={`/student/course/${courseId}`}
          className="cascade-press inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-line bg-recessed px-3.5 text-xs font-bold text-ink hover:border-brand/45 hover:text-brand"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
          صفحه اصلی درس
        </Link>
      </div>

      {/* 3 Dedicated Course Pillars Navigation with Sliding Active Pill (RTL-aware) */}
      <nav
        aria-label="بخش‌های تخصصی درس"
        className="relative mt-4 grid grid-cols-3 rounded-2xl border border-line bg-recessed p-1.5"
      >
        {/* Animated sliding pill indicator (GPU transform only; RTL moves left as index increases) */}
        <span
          aria-hidden="true"
          className="tab-pill-slider pointer-events-none absolute inset-y-1.5 right-1.5 w-[calc((100%-0.75rem)/3)] rounded-xl border border-gold/55 bg-surface shadow-sm"
          style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
        />

        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`cascade-press relative z-10 flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center text-xs font-extrabold transition-colors sm:flex-row sm:gap-2 sm:text-sm ${
                isActive ? "text-brand" : "text-muted hover:text-ink"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
