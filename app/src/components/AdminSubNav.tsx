import Link from "next/link";
import { GraduationCap, Settings2, ShieldCheck, Users } from "@/components/AppIcon";

const TABS = [
  { id: "students" as const, href: "/admin/students", label: "دانشجو", icon: Users },
  { id: "professors" as const, href: "/admin/professors", label: "استاد", icon: GraduationCap },
  { id: "site" as const, href: "/admin/site", label: "مدیریت سایت", icon: Settings2 },
];

export default function AdminSubNav({
  activeTab,
  title,
  subtitle,
}: {
  activeTab: "students" | "professors" | "site";
  title: string;
  subtitle: string;
}) {
  return (
    <section className="glass-surface rounded-[1.75rem] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/55 bg-recessed px-3 py-1 text-[11px] font-extrabold text-brand">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            پنل مدیریت · دانشگاه علوم پزشکی قم
          </span>
          <h1 className="mt-2 text-xl font-extrabold text-ink sm:text-2xl">{title}</h1>
          <p className="mt-1 text-xs leading-6 text-muted sm:text-sm">{subtitle}</p>
        </div>

        <nav
          aria-label="بخش‌های پنل مدیریت"
          className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-line bg-recessed p-1.5"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <Link
                key={tab.id}
                href={tab.href}
                className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold transition-colors ${
                  isActive
                    ? "bg-[#0E3B2E] text-[#FFFDF7] shadow-sm dark:bg-[#7FC8A9] dark:text-[#0C120F]"
                    : "text-muted hover:bg-surface hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </section>
  );
}
