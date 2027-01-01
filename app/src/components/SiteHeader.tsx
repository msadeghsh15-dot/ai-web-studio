import Link from "next/link";
import { BookOpen } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

interface SiteHeaderProps {
  currentPath?: "/" | "/catalog";
  rightSlot?: React.ReactNode;
}

export default function SiteHeader({ currentPath = "/", rightSlot }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-6">
        <Link href="/" className="inline-flex min-h-[44px] items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#0E3B2E] text-[#FFFDF7] ring-1 ring-gold/40 dark:bg-[#7FC8A9] dark:text-[#0C120F]">
            <BookOpen className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <span className="text-base font-extrabold tracking-tight text-ink">دفتر مطالعه</span>
        </Link>

        {/* Desktop navigation — hidden on mobile so mobile stays ultra-clean (Muse Round 27 & 28) */}
        <nav aria-label="ناوبری اصلی" className="hidden items-center gap-1 md:flex">
          <Link
            href="/"
            className={`inline-flex min-h-[44px] items-center rounded-2xl px-3.5 text-sm font-bold transition-colors ${
              currentPath === "/"
                ? "bg-recessed text-brand ring-1 ring-gold/45"
                : "text-muted hover:text-ink"
            }`}
          >
            خانه
          </Link>
          <Link
            href="/catalog"
            className={`inline-flex min-h-[44px] items-center rounded-2xl px-3.5 text-sm font-bold transition-colors ${
              currentPath === "/catalog"
                ? "bg-recessed text-brand ring-1 ring-gold/45"
                : "text-muted hover:text-ink"
            }`}
          >
            کاتالوگ دروس
          </Link>
          <Link
            href="/professor/login"
            className="inline-flex min-h-[44px] items-center rounded-2xl px-3.5 text-sm font-bold text-muted transition-colors hover:text-ink"
          >
            ورود اساتید
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {rightSlot ?? (
            <Link
              href="/auth/login"
              className="btn-luxury-primary inline-flex min-h-[44px] items-center rounded-2xl px-4 text-xs font-bold sm:px-5 sm:text-sm"
            >
              ورود دانشجو
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
