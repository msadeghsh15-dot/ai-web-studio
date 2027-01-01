"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Compass, Layers, Trophy } from "lucide-react";

const ITEMS = [
  { href: "/catalog", label: "دروس", icon: Compass },
  { href: "/student/study", label: "مطالعه", icon: BookOpen },
  { href: "/student/flashcards", label: "فلش‌کارت", icon: Layers },
  { href: "/student/battle", label: "حریف سایه", icon: Trophy },
];

export default function StudentBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="ناوبری پایین دانشجو"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-[11px] font-bold ${
                active ? "text-brand" : "text-muted"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
