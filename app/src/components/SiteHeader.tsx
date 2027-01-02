"use client";

import { useId, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ChevronLeft,
  GraduationCap,
  Home,
  Layers,
  LogIn,
  Menu,
  UserPlus,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import SlideDrawer from "@/components/SlideDrawer";

interface SiteHeaderProps {
  currentPath?: "/" | "/catalog";
  rightSlot?: React.ReactNode;
}

export default function SiteHeader({ currentPath = "/", rightSlot }: SiteHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navDrawerId = useId();

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 md:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="باز کردن منوی کشویی دروس و صفحات"
              aria-expanded={drawerOpen}
              aria-controls={navDrawerId}
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-recessed text-ink transition-colors hover:border-brand/40"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <Link href="/" className="inline-flex min-h-[44px] items-center gap-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#0E3B2E] text-[#FFFDF7] ring-1 ring-gold/40 dark:bg-[#7FC8A9] dark:text-[#0C120F]">
                <BookOpen className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span className="text-base font-extrabold tracking-tight text-ink">دفتر مطالعه</span>
            </Link>
          </div>

          {/* Desktop navigation */}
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

      {/* RTL Right-Side Sliding Navigation & Medical Sciences Track Drawer */}
      <SlideDrawer
        id={navDrawerId}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="دفتر مطالعه علوم پزشکی"
        subtitle="دسترسی سریع به رشته، ترم و محیط مطالعه"
        side="right"
      >
        <div className="space-y-5">
          <div className="rounded-3xl border border-gold/45 bg-recessed p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-brand">
              <Layers className="h-4 w-4" aria-hidden="true" />
              <span>مسیر فعال دانشگاه علوم پزشکی</span>
            </div>
            <p className="mt-2 text-sm font-extrabold text-ink">
              مهندسی بهداشت حرفه‌ای و ایمنی
            </p>
            <p className="mt-1 text-xs text-muted">
              ترم ۳ · ساختار ۹ درس تخصصی
            </p>
            <Link
              href="/catalog"
              onClick={() => setDrawerOpen(false)}
              className="btn-luxury-primary mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-xs font-bold"
            >
              باز کردن کاتالوگ ترم ۳
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <nav aria-label="فهرست پنل کشویی" className="space-y-1.5">
            <Link
              href="/"
              onClick={() => setDrawerOpen(false)}
              className={`flex min-h-[48px] items-center justify-between rounded-2xl px-3.5 text-sm font-bold transition-colors ${
                currentPath === "/"
                  ? "border border-gold/45 bg-recessed text-brand"
                  : "text-ink hover:bg-recessed"
              }`}
            >
              <span className="flex items-center gap-3">
                <Home className="h-4 w-4" aria-hidden="true" />
                صفحه اصلی
              </span>
              <ChevronLeft className="h-4 w-4 opacity-60" aria-hidden="true" />
            </Link>

            <Link
              href="/catalog"
              onClick={() => setDrawerOpen(false)}
              className={`flex min-h-[48px] items-center justify-between rounded-2xl px-3.5 text-sm font-bold transition-colors ${
                currentPath === "/catalog"
                  ? "border border-gold/45 bg-recessed text-brand"
                  : "text-ink hover:bg-recessed"
              }`}
            >
              <span className="flex items-center gap-3">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                کاتالوگ دروس علوم پزشکی
              </span>
              <ChevronLeft className="h-4 w-4 opacity-60" aria-hidden="true" />
            </Link>

            <Link
              href="/auth/login"
              onClick={() => setDrawerOpen(false)}
              className="flex min-h-[48px] items-center justify-between rounded-2xl px-3.5 text-sm font-bold text-ink transition-colors hover:bg-recessed"
            >
              <span className="flex items-center gap-3">
                <LogIn className="h-4 w-4" aria-hidden="true" />
                ورود دانشجو
              </span>
              <ChevronLeft className="h-4 w-4 opacity-60" aria-hidden="true" />
            </Link>

            <Link
              href="/auth/register"
              onClick={() => setDrawerOpen(false)}
              className="flex min-h-[48px] items-center justify-between rounded-2xl px-3.5 text-sm font-bold text-ink transition-colors hover:bg-recessed"
            >
              <span className="flex items-center gap-3">
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                ساخت حساب دانشجویی
              </span>
              <ChevronLeft className="h-4 w-4 opacity-60" aria-hidden="true" />
            </Link>

            <Link
              href="/professor/login"
              onClick={() => setDrawerOpen(false)}
              className="flex min-h-[48px] items-center justify-between rounded-2xl px-3.5 text-sm font-bold text-muted transition-colors hover:bg-recessed hover:text-ink"
            >
              <span className="flex items-center gap-3">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                ورود اساتید
              </span>
              <ChevronLeft className="h-4 w-4 opacity-60" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </SlideDrawer>
    </>
  );
}
