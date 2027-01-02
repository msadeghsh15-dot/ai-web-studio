import Link from "next/link";
import { BookMarked, FileText, Flame, GraduationCap } from "lucide-react";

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

  return (
    <header className="luxury-panel rounded-[1.75rem] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-extrabold text-ink sm:text-2xl">{courseTitle}</h1>
          {instructorName && (
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-brand sm:text-sm">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              {instructorName}
            </p>
          )}
        </div>
        <Link
          href="/catalog"
          className="inline-flex min-h-[40px] items-center rounded-xl border border-line bg-recessed px-3 text-xs font-bold text-ink hover:border-brand/40"
        >
          کاتالوگ دروس
        </Link>
      </div>

      {/* 3 Dedicated Course Pillars Navigation */}
      <nav
        aria-label="بخش‌های تخصصی درس"
        className="mt-4 grid grid-cols-3 gap-2 rounded-2xl border border-line bg-recessed p-1.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <Link
              key={tab.key}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center text-xs font-extrabold transition-colors sm:flex-row sm:gap-2 sm:text-sm ${
                isActive
                  ? "border border-gold/55 bg-surface text-brand shadow-sm"
                  : "text-muted hover:text-ink"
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
