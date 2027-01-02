"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Home, LogIn } from "@/components/AppIcon";

const NAV_ITEMS = [
  { href: "/", label: "خانه", icon: Home },
  { href: "/catalog", label: "علوم پزشکی قم", icon: Building2 },
  { href: "/auth/login", label: "ورود دانشجو", icon: LogIn },
];

export default function PublicBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="ناوبری سریع موبایل"
      className="no-print fixed inset-x-4 bottom-4 z-40 md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="floating-dock mx-auto grid max-w-sm grid-cols-3 gap-1.5 rounded-[24px] p-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-[18px] px-2 text-xs font-bold transition-colors ${
                active
                  ? "border border-gold/60 bg-recessed text-brand"
                  : "border border-transparent text-muted hover:text-ink"
              }`}
            >
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
