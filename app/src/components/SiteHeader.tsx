"use client";

import { useCallback, useId, useState } from "react";
import Link from "next/link";
import { BookOpen, Building2, Menu } from "@/components/AppIcon";
import ThemeToggle from "@/components/ThemeToggle";
import SlideDrawer from "@/components/SlideDrawer";
import CascadingCourseNavigator from "@/components/CascadingCourseNavigator";
import GlobalAnnouncementBanner from "@/components/GlobalAnnouncementBanner";

interface SiteHeaderProps {
  currentPath?: "/" | "/catalog";
  rightSlot?: React.ReactNode;
}

export default function SiteHeader({ currentPath = "/", rightSlot }: SiteHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [initialPanel, setInitialPanel] = useState<"root" | "majors">("root");
  const [drawerMeta, setDrawerMeta] = useState({
    title: "منوی دفتر مطالعه",
    subtitle: "دانشگاه علوم پزشکی قم",
  });
  const navDrawerId = useId();

  const openDrawerAt = useCallback((panel: "root" | "majors") => {
    setInitialPanel(panel);
    setDrawerOpen(true);
  }, []);

  const handleMetaChange = useCallback((meta: { title: string; subtitle: string }) => {
    setDrawerMeta(meta);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 md:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openDrawerAt("root")}
              aria-label="باز کردن منوی کناری"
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
            <button
              type="button"
              onClick={() => openDrawerAt("majors")}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl px-3.5 text-sm font-bold transition-colors ${
                currentPath === "/catalog"
                  ? "bg-recessed text-brand ring-1 ring-gold/45"
                  : "text-ink hover:bg-recessed hover:text-brand"
              }`}
            >
              <Building2 className="h-4 w-4 text-brand" aria-hidden="true" />
              دانشگاه علوم پزشکی قم
            </button>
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

      <GlobalAnnouncementBanner />

      {/* RTL Right-Side Sliding Drawer: Main Menu -> QUMS Majors -> Terms -> Courses (+ Admin Panel) */}
      <SlideDrawer
        id={navDrawerId}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={drawerMeta.title}
        subtitle={drawerMeta.subtitle}
        side="right"
      >
        <CascadingCourseNavigator
          open={drawerOpen}
          initialPanel={initialPanel}
          onNavigate={() => setDrawerOpen(false)}
          onPanelMetaChange={handleMetaChange}
        />
      </SlideDrawer>
    </>
  );
}
