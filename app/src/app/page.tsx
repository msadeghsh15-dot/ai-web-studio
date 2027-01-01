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
              className="inline-flex min-h-[44px] items-center rounded-xl border border-line px-3 py-2 text-xs font-medium text-muted motion-safe:transition-colors hover:border-brand/40 hover:text-ink"
            >
              کاتالوگ دروس
            </Link>
            <Link
              href="/professor/login"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-line px-3 py-2 text-xs font-medium text-muted motion-safe:transition-colors hover:border-brand/40 hover:text-ink"
            >
              ورود اساتید
            </Link>
            <Link
              href="/auth/login"
              className="inline-flex min-h-[44px] items-center rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white motion-safe:transition-opacity hover:opacity-95 dark:text-paper"
            >
              ورود دانشجو
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-12 px-4 py-8 md:py-12">
        {/* HERO SECTION — Real Generated Video & High-Res WebP Poster (Zero Decorative SVG) */}
        <section className="animate-fade-up grid items-center gap-8 rounded-3xl border border-line bg-surface p-6 shadow-sm md:grid-cols-12 md:p-10">
          <div className="space-y-4 md:col-span-7">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-progress/10 px-3 py-1 text-xs font-bold text-progress">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              ساختار دانشگاهی: رشته ← ترم ← درس ← فصل
            </p>
            <h1 className="text-3xl font-extrabold leading-snug md:text-4xl">
              هر جزوه، دقیقاً با منبع و صفحه؛ بدون شلوغی و بدون حواس‌پرتی
            </h1>
            <p className="max-w-2xl text-base text-muted">
              حساب کاربری بسازید، ساختار رشته‌ها و سرفصل درس‌ها را در کاتالوگ واقعی ببینید و پس از فعال‌سازی اشتراک هر درس توسط مدیر، به درس‌نامه، بانک سؤال، فلش‌کارت مرور فاصله‌دار (SM-2) و بخش شب امتحان دسترسی پیدا کنید.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/catalog"
                className="inline-flex min-h-[44px] items-center rounded-2xl bg-brand px-6 py-3 text-sm font-bold text-white shadow-sm motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 dark:text-paper"
              >
                مشاهده کاتالوگ دروس ({publishedCourseCount} درس در {publishedMajorCount} رشته)
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex min-h-[44px] items-center rounded-2xl border border-line bg-paper px-5 py-3 text-sm font-bold text-ink motion-safe:transition-colors hover:border-brand/40"
              >
                ساخت حساب دانشجویی
              </Link>
              <Link
                href="/professor/register"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-line bg-paper px-5 py-3 text-sm font-bold text-ink motion-safe:transition-colors hover:border-brand/40"
              >
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                ثبت‌نام استاد با کد تأیید
              </Link>
            </div>
          </div>

          <div className="md:col-span-5">
            <div className="animate-float-slow overflow-hidden rounded-2xl border border-line/80 bg-paper shadow-md">
              <video
                className="aspect-video w-full object-cover"
                autoPlay
                loop
                muted
                playsInline
                poster="/media/hero-study.webp"
                aria-label="نمای متحرک محیط مطالعه آرام دفتر مطالعه"
              >
                <source src="/media/hero-motion.mp4" type="video/mp4" />
                <img
                  src="/media/hero-study.webp"
                  alt="محیط مطالعه آرام دفتر مطالعه"
                  className="aspect-video w-full object-cover"
                />
              </video>
            </div>
          </div>
        </section>

        {/* EDITORIAL FEATURE SHOWCASE — Raster Image + Key Guarantees */}
        <section className="animate-fade-up stagger-2 grid items-center gap-6 md:grid-cols-12">
          <div className="overflow-hidden rounded-3xl border border-line bg-surface shadow-sm md:col-span-5">
            <img
              src="/media/feature-card.webp"
              alt="نمای دفتر مطالعه با جزوه و فلش‌کارت"
              loading="lazy"
              className="aspect-[4/5] w-full object-cover"
            />
          </div>

          <div className="grid gap-4 md:col-span-7">
            <div className="card-interactive flex gap-3.5 rounded-2xl border border-line bg-surface p-5">
              <ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-progress" aria-hidden="true" />
              <div>
                <h2 className="font-bold">فقط از منبع واقعی جزوه</h2>
                <p className="mt-1 text-sm text-muted">
                  زیر هر درس‌نامه، سؤال و فلش‌کارت، شماره صفحه و بخش دقیق جزوه درج می‌شود و موارد نامطمئن با هشدار مشخص هستند.
                </p>
              </div>
            </div>
            <div className="card-interactive flex gap-3.5 rounded-2xl border border-line bg-surface p-5">
              <Timer className="mt-1 h-6 w-6 shrink-0 text-amber" aria-hidden="true" />
              <div>
                <h2 className="font-bold">مرور فاصله‌دار SM-2، روزشمار و حالت تمرکز</h2>
                <p className="mt-1 text-sm text-muted">
                  فلش‌کارت‌های سه‌بعدی سررسیدشده، تصحیح امن سمت سرور و حالت تمرکز بدون حواس‌پرتی برای آمادگی امتحان.
                </p>
              </div>
            </div>
            <div className="card-interactive flex gap-3.5 rounded-2xl border border-line bg-surface p-5">
              <GraduationCap className="mt-1 h-6 w-6 shrink-0 text-brand" aria-hidden="true" />
              <div>
                <h2 className="font-bold">همراه اساتید، با مالکیت و گزارش شفاف</h2>
                <p className="mt-1 text-sm text-muted">
                  پنل اختصاصی اساتید برای افزودن سؤال رسمی، رصد پیشرفت واقعی دانشجویان هر درس و خروجی گزارش ماهانه قابل چاپ.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
