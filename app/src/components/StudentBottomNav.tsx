"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { BookOpen, Compass, Home, Layers, Trophy, User } from "@/components/AppIcon";

type NavItem = {
  href: string;
  label: string;
  icon: typeof Compass;
  active: boolean;
};

/**
 * Mobile bottom nav with ZERO dead 404 routes and proper aria-current="page"
 * (Muse Round 5 fix).
 */
export default function StudentBottomNav({ courseId }: { courseId?: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") ?? "study";

  const items: NavItem[] = courseId
    ? [
        {
          href: "/catalog",
          label: "دروس",
          icon: Compass,
          active: pathname === "/catalog",
        },
        {
          href: `/student/course/${courseId}?tab=study`,
          label: "مطالعه",
          icon: BookOpen,
          active: pathname === `/student/course/${courseId}` && currentTab === "study",
        },
        {
          href: `/student/course/${courseId}?tab=flashcards`,
          label: "فلش‌کارت",
          icon: Layers,
          active: pathname === `/student/course/${courseId}` && currentTab === "flashcards",
        },
        {
          href: `/student/course/${courseId}?tab=shadow`,
          label: "حریف سایه",
          icon: Trophy,
          active: pathname === `/student/course/${courseId}` && currentTab === "shadow",
        },
      ]
    : [
        {
          href: "/",
          label: "خانه",
          icon: Home,
          active: pathname === "/",
        },
        {
          href: "/catalog",
          label: "کاتالوگ دروس",
          icon: Compass,
          active: pathname.startsWith("/catalog"),
        },
        {
          href: "/auth/login",
          label: "حساب کاربری",
          icon: User,
          active: pathname.startsWith("/auth"),
        },
      ];

  return (
    <nav
      aria-label="ناوبری پایین دانشجو"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur md:hidden"
    >
      <div
        className={`mx-auto grid max-w-md ${
          items.length === 4 ? "grid-cols-4" : "grid-cols-3"
        }`}
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-bold ${
                item.active ? "text-brand" : "text-muted"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
