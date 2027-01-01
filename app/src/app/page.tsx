import Link from "next/link";
import { BookOpen, GraduationCap, ShieldCheck, Sparkles, Timer } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";

export default async function HomePage() {
  let publishedCourseCount = 0;
  let publishedMajorCount = 0;

  try {
    const supabase = await createServerSupabase();
    const [majorsCountRes, coursesCountRes] = await Promise.all([
      supabase.from("majors").select("id", { count: "exact", head: true }).eq("status", "published"),
      supabase.from("courses").select("id", { count: "exact", head: true }).eq("status", "published"),
    ]);
    publishedMajorCount = majorsCountRes.count ?? 0;
    publishedCourseCount = coursesCountRes.count ?? 0;
  } catch {
    // Graceful fallback during static build or unconfigured preview
  }

  return (
    <div className="min-h-screen pb-20 md:pb-10">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white dark:text-paper">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-base font-extrabold leading-tight">دفتر مطالعه</p>
              <p className="text-xs text-muted">پلتفرم دقیق جزوه، آزمون و مرور</p>
            </div>
          </div>
          <nav aria-label="ناوبری اصلی" className="flex items-center gap-2">
            <Link
              href="/catalog"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-line px-3 py-2 text-xs font-medium text-muted hover:text-ink"
            >
              کاتالوگ دروس
            </Link>
            <Link
              href="/professor/login"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-line px-3 py-2 text-xs font-medium text-muted hover:text-ink"
            >
              ورود اساتید
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex min-h-[44px] items-center rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white dark:text-paper"
            >
              ورود دانشجو
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-12 px-4 py-10">
        <section className="rounded-3xl border border-line bg-surface p-6 md:p-10">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-progress">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            ساختار دانشگاهی: رشته ← ترم ← درس ← فصل
          </p>
          <h1 className="mt-3 text-3xl font-extrabold leading-snug md:text-4xl">
            هر جزوه، دقیقاً با منبع و صفحه؛ بدون شلوغی و بدون حواس‌پرتی
          </h1>
          <p className="mt-4 max-w-2xl text-base text-muted">
            حساب کاربری بسازید، ساختار رشته‌ها و سرفصل درس‌ها را در کاتالوگ واقعی ببینید و پس از فعال‌سازی اشتراک هر درس توسط مدیر، به درس‌نامه، بانک سؤال، فلش‌کارت مرور فاصله‌دار (SM-2) و بخش شب امتحان دسترسی پیدا کنید.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/catalog"
              className="inline-flex min-h-[44px] items-center rounded-2xl bg-brand px-6 py-3 text-sm font-bold text-white dark:text-paper"
            >
              مشاهده کاتالوگ دروس ({publishedCourseCount} درس در {publishedMajorCount} رشته)
            </Link>
            <Link
              href="/auth/register"
              className="inline-flex min-h-[44px] items-center rounded-2xl border border-line bg-paper px-5 py-3 text-sm font-bold text-ink"
            >
              ساخت حساب دانشجویی
            </Link>
            <Link
              href="/professor/register"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-line bg-paper px-5 py-3 text-sm font-bold text-ink"
            >
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              ثبت‌نام استاد با کد تأیید
            </Link>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="flex gap-3 rounded-2xl border border-line bg-surface p-5">
            <ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-progress" aria-hidden="true" />
            <div>
              <h2 className="font-bold">فقط از منبع واقعی جزوه</h2>
              <p className="mt-1 text-sm text-muted">
                زیر هر درس‌نامه، سؤال و فلش‌کارت، شماره صفحه و بخش دقیق جزوه درج می‌شود و موارد نامطمئن با هشدار مشخص هستند.
              </p>
            </div>
          </div>
          <div className="flex gap-3 rounded-2xl border border-line bg-surface p-5">
            <Timer className="mt-1 h-6 w-6 shrink-0 text-amber" aria-hidden="true" />
            <div>
              <h2 className="font-bold">مرور فاصله‌دار SM-2، روزشمار و حالت تمرکز</h2>
              <p className="mt-1 text-sm text-muted">
                فلش‌کارت‌های سررسیدشده، تصحیح امن سمت سرور و حالت تمرکز بدون حواس‌پرتی برای آمادگی امتحان.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
