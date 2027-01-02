import Link from "next/link";
import { BookOpen } from "@/components/AppIcon";

export default function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-surface/70 pb-28 pt-10 md:mt-24 md:pb-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 md:flex-row md:items-center md:justify-between md:px-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#0E3B2E] text-[#FFFDF7] ring-1 ring-gold/40 dark:bg-[#7FC8A9] dark:text-[#0C120F]">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-extrabold text-ink">دفتر مطالعه</span>
          </div>
          <p className="text-xs text-muted">
            مطالعه ساختارمند دانشگاهی با ارجاع مستقیم به شماره صفحه جزوه.
          </p>
        </div>

        <nav aria-label="لینک‌های فوتر" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold">
          <Link href="/" className="inline-flex min-h-[44px] items-center text-muted hover:text-brand">
            صفحه اصلی
          </Link>
          <Link href="/catalog" className="inline-flex min-h-[44px] items-center text-muted hover:text-brand">
            کاتالوگ دروس
          </Link>
          <Link href="/auth/register" className="inline-flex min-h-[44px] items-center text-muted hover:text-brand">
            ثبت‌نام دانشجو
          </Link>
          <Link href="/professor/register" className="inline-flex min-h-[44px] items-center text-muted hover:text-brand">
            ثبت‌نام اساتید
          </Link>
        </nav>
      </div>
    </footer>
  );
}
