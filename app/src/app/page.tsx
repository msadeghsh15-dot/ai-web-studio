import Link from "next/link";
import { ArrowLeft, BookOpen, GraduationCap, ShieldCheck, Timer } from "lucide-react";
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
    <div className="min-h-screen pb-24 md:pb-14">
      {/* Architectural Glass Header */}
      <header className="sticky top-0 z-20 border-b border-line/80 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 md:px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-brand text-white shadow-sm dark:text-paper">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-base font-extrabold tracking-tight text-ink">دفتر مطالعه</p>
              <p className="text-[11px] font-medium text-muted">معمار آرامش و دقت در مطالعه دانشگاهی</p>
            </div>
          </Link>

          <nav aria-label="ناوبری اصلی" className="flex items-center gap-2">
            <Link
              href="/catalog"
              className="inline-flex min-h-[44px] items-center rounded-xl border border-line/90 bg-paper/70 px-3.5 text-xs font-bold text-ink transition-colors hover:border-brand/40"
            >
              کاتالوگ دروس
            </Link>
            <Link
              href="/professor/login"
              className="hidden min-h-[44px] items-center rounded-xl border border-line/90 bg-paper/70 px-3.5 text-xs font-bold text-muted transition-colors hover:border-brand/40 hover:text-ink sm:inline-flex"
            >
              ورود اساتید
            </Link>
            <Link
              href="/auth/login"
              className="btn-luxury-primary inline-flex min-h-[44px] items-center rounded-xl px-4 text-xs font-bold sm:px-5 sm:text-sm"
            >
              ورود دانشجو
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-16 px-4 py-10 md:space-y-24 md:px-6 md:py-16">
        {/* SECTION 1: ASYMMETRIC LUXURY EDITORIAL HERO */}
        <section className="animate-fade-up grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-6 lg:col-span-6">
            <p className="text-xs font-bold tracking-wide text-amber">
              رشته ← ترم ← درس ← فصل · مستند به صفحه دقیق جزوه
            </p>
            <h1 className="text-3xl font-extrabold leading-[1.35] tracking-tight text-ink sm:text-4xl lg:text-[2.75rem]">
              مطالعه دانشگاهی،
              <span className="block text-brand">دقیق، آرام و بی‌حواس‌پرتی</span>
            </h1>
            <p className="max-w-xl text-base leading-8 text-muted">
              هر درس‌نامه، سؤال و فلش‌کارت مستقیماً از رفرنس واقعی همان درس ساخته می‌شود. ساختار رشته‌ها را در کاتالوگ ببینید و پس از فعال‌سازی، با مرور فاصله‌دار SM-2 و تصحیح امن سمت سرور برای امتحان آماده شوید.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/catalog"
                className="btn-luxury-primary inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-6 text-sm font-bold"
              >
                مشاهده کاتالوگ دروس
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex min-h-[48px] items-center rounded-2xl border border-line bg-surface px-5 text-sm font-bold text-ink shadow-sm transition-colors hover:border-brand/40"
              >
                ساخت حساب دانشجویی
              </Link>
            </div>

            {/* Quiet Architectural Metrics Strip */}
            <div className="grid grid-cols-3 gap-4 border-t border-line/80 pt-6">
              <div>
                <p className="text-2xl font-extrabold text-ink">{publishedMajorCount}</p>
                <p className="text-xs text-muted">رشته فعال</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-ink">{publishedCourseCount}</p>
                <p className="text-xs text-muted">درس منتشرشده</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-ink">۸ نوع</p>
                <p className="text-xs text-muted">سؤال تعاملی استاندارد</p>
              </div>
            </div>
          </div>

          {/* Cinema-Framed Hero Video with Brass Hairline Bezel */}
          <div className="lg:col-span-6">
            <div className="luxury-frame animate-float-slow overflow-hidden rounded-[2rem] bg-surface p-2">
              <div className="overflow-hidden rounded-[1.5rem] bg-paper">
                <video
                  className="aspect-video w-full object-cover"
                  autoPlay
                  loop
                  muted
                  playsInline
                  poster="/media/hero-study.webp"
                  aria-label="نمای متحرک محیط آرام دفتر مطالعه"
                >
                  <source src="/media/hero-motion.mp4" type="video/mp4" />
                  <img
                    src="/media/hero-study.webp"
                    alt="محیط آرام دفتر مطالعه"
                    className="aspect-video w-full object-cover"
                  />
                </video>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: EDITORIAL CRAFT SHOWCASE (Asymmetric Raster + Architectural Guarantees) */}
        <section className="animate-fade-up stagger-2 luxury-panel grid items-center gap-8 rounded-[2rem] p-6 md:grid-cols-12 md:p-10">
          <div className="overflow-hidden rounded-3xl border border-line/80 bg-paper md:col-span-5">
            <img
              src="/media/feature-card.webp"
              alt="نمای دفتر مطالعه و مرور دقیق جزوه‌ها"
              loading="lazy"
              className="aspect-[4/5] w-full object-cover"
            />
          </div>

          <div className="space-y-6 md:col-span-7">
            <div className="space-y-2">
              <p className="text-xs font-bold text-progress">چرا دفتر مطالعه متفاوت است؟</p>
              <h2 className="text-2xl font-extrabold leading-snug text-ink md:text-3xl">
                طراحی‌شده مثل یک کتابخانه اختصاصی؛ نه یک اپلیکیشن شلوغ
              </h2>
            </div>

            <div className="space-y-4">
              <div className="card-interactive flex gap-4 rounded-2xl border border-line/80 bg-paper/60 p-5">
                <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-progress" aria-hidden="true" />
                <div>
                  <h3 className="text-base font-extrabold text-ink">صداقت مطلق با منبع و شماره صفحه</h3>
                  <p className="mt-1 text-sm leading-7 text-muted">
                    زیر هر پاراگراف درس‌نامه، سؤال و فلش‌کارت، شماره صفحه دقیق جزوه درج می‌شود و موارد نیازمند بازبینی شفاف علامت‌گذاری شده‌اند.
                  </p>
                </div>
              </div>

              <div className="card-interactive flex gap-4 rounded-2xl border border-line/80 bg-paper/60 p-5">
                <Timer className="mt-0.5 h-6 w-6 shrink-0 text-amber" aria-hidden="true" />
                <div>
                  <h3 className="text-base font-extrabold text-ink">حافظه بلندمدت با SM-2 و حریف سایه</h3>
                  <p className="mt-1 text-sm leading-7 text-muted">
                    فلش‌کارت‌های سه‌بعدی با زمان‌بندی هوشمند مرور، یادداشت خصوصی برای هر بخش، حالت تمرکز و رقابت سالم با میانگین واقعی کلاس.
                  </p>
                </div>
              </div>

              <div className="card-interactive flex gap-4 rounded-2xl border border-line/80 bg-paper/60 p-5">
                <GraduationCap className="mt-0.5 h-6 w-6 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <h3 className="text-base font-extrabold text-ink">همراه اساتید با مالکیت و گزارش شفاف</h3>
                  <p className="mt-1 text-sm leading-7 text-muted">
                    اساتید با کد دعوت اختصاصی وارد می‌شوند، سؤالات رسمی اضافه می‌کنند و گزارش ماهانه قابل چاپ و CSV از پیشرفت واقعی دانشجویان می‌گیرند.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/professor/register"
                className="inline-flex min-h-[44px] items-center gap-2 text-sm font-bold text-brand hover:underline"
              >
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                استاد هستید؟ ثبت‌نام با کد دعوت اختصاصی
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
