import Link from "next/link";
import { ArrowLeft, BookOpen, GraduationCap, ShieldCheck, Timer } from "lucide-react";
import { createServerSupabase } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import PublicBottomNav from "@/components/PublicBottomNav";
import SiteFooter from "@/components/SiteFooter";
import HeroCinemaMedia from "@/components/HeroCinemaMedia";
import InteractiveHeroPreview from "@/components/InteractiveHeroPreview";

const MAJOR_SHOWCASE = [
  {
    key: "engineering",
    title: "مهندسی و فنی",
    subtitle: "تحلیل، طراحی و حل مسئله",
    image: "/media/majors/engineering.webp",
  },
  {
    key: "medical",
    title: "پزشکی و علوم پایه",
    subtitle: "آناتومی، فیزیولوژی و بالین",
    image: "/media/majors/medical.webp",
  },
  {
    key: "law",
    title: "حقوق و علوم انسانی",
    subtitle: "متون، قوانین و استدلال",
    image: "/media/majors/law.webp",
  },
  {
    key: "science",
    title: "علوم پایه و ریاضی",
    subtitle: "اثبات، فرمول و تمرین هدفمند",
    image: "/media/majors/science.webp",
  },
] as const;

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

  const hasLiveCatalog = publishedMajorCount > 0 || publishedCourseCount > 0;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader currentPath="/" />

      <main
        id="main-content"
        className="mx-auto max-w-6xl space-y-10 px-4 pb-8 pt-5 sm:space-y-14 sm:pt-8 md:px-6"
      >
        {/* SECTION 1: MOBILE-FIRST ROYAL CINEMA HERO (Muse Round 27 & 28) */}
        <section className="animate-fade-up relative overflow-hidden rounded-[1.75rem] border border-line bg-[#0C120F] shadow-xl">
          <div className="relative min-h-[470px] sm:min-h-[500px] lg:min-h-[520px]">
            <HeroCinemaMedia variant="overlay" />

            {/* Rich bottom gradient scrim so Persian typography stays crisp on any frame */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C120F]/95 via-[#0C120F]/65 to-[#0C120F]/25"
            />

            <div className="relative z-10 flex min-h-[470px] flex-col justify-end p-5 sm:min-h-[500px] sm:p-10 lg:min-h-[520px] lg:max-w-2xl">
              <div className="space-y-4">
                <h1 className="text-[2.125rem] font-extrabold leading-[1.25] tracking-tight text-[#FFFDF7] sm:text-5xl">
                  مطالعه دانشگاهی،
                  <span className="mt-1 block text-[#D9B36A]">دقیق، آرام و بی‌حواس‌پرتی</span>
                </h1>

                <p className="max-w-xl text-base leading-[1.9] text-[#EDF2EC]/90">
                  درس‌نامه، آزمون استاندارد و فلش‌کارت مستند به صفحه دقیق جزوه رسمی؛ برای تمرکز عمیق در شب امتحان.
                </p>

                <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:items-center sm:gap-3">
                  <Link
                    href="/catalog"
                    className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FFFDF7] px-6 text-sm font-extrabold text-[#0E3B2E] shadow-md transition-transform active:scale-[0.98] sm:w-auto sm:hover:bg-[#F6F1E7]"
                  >
                    مشاهده کاتالوگ دروس
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/auth/register"
                    className="inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-[#FFFDF7]/30 bg-[#0C120F]/45 px-5 text-sm font-bold text-[#FFFDF7] backdrop-blur-sm transition-colors hover:border-[#D9B36A]/70 sm:w-auto"
                  >
                    ساخت حساب دانشجویی
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Show verified live counts ONLY when real DB rows exist — never anti-selling 0s */}
          {hasLiveCatalog && (
            <div className="grid grid-cols-3 divide-x divide-x-reverse divide-[#26332A] border-t border-[#26332A] bg-[#141C17] px-4 py-3.5 text-center">
              <div>
                <p className="text-lg font-extrabold text-[#EDF2EC]">
                  {publishedMajorCount.toLocaleString("fa-IR")}
                </p>
                <p className="text-xs text-[#A7B3A8]">رشته فعال</p>
              </div>
              <div>
                <p className="text-lg font-extrabold text-[#EDF2EC]">
                  {publishedCourseCount.toLocaleString("fa-IR")}
                </p>
                <p className="text-xs text-[#A7B3A8]">درس منتشرشده</p>
              </div>
              <div>
                <p className="text-lg font-extrabold text-[#D9B36A]">
                  {(8).toLocaleString("fa-IR")} نوع
                </p>
                <p className="text-xs text-[#A7B3A8]">سؤال تعاملی</p>
              </div>
            </div>
          )}
        </section>

        {/* SECTION 2: LIVE INTERACTIVE PRODUCT PREVIEW */}
        <InteractiveHeroPreview />

        {/* SECTION 3: EDITORIAL ARCHITECTURAL GUARANTEES (Hairline Gold Dividers, No 3-Card Trio) */}
        <section
          aria-labelledby="editorial-craft-heading"
          className="animate-fade-up stagger-1 luxury-panel overflow-hidden rounded-[1.75rem]"
        >
          <div className="grid items-stretch lg:grid-cols-12">
            <div className="relative bg-recessed lg:col-span-5">
              <img
                src="/media/feature-card.webp"
                alt="نمای کتابخانه آرام و مرور دقیق جزوه‌های دانشگاهی"
                loading="lazy"
                className="aspect-[16/10] h-full w-full object-cover lg:aspect-auto"
              />
            </div>

            <div className="flex flex-col justify-between p-5 sm:p-8 lg:col-span-7">
              <div className="space-y-2">
                <h2
                  id="editorial-craft-heading"
                  className="text-xl font-extrabold leading-snug text-ink sm:text-2xl"
                >
                  طراحی‌شده مثل یک کتابخانه اختصاصی؛ نه یک اپلیکیشن شلوغ
                </h2>
                <p className="text-sm leading-7 text-muted">
                  مسیر مطالعه از رشته و ترم تا فصل و صفحه دقیق جزوه، با تمرکز بر یادگیری عمیق و بدون حواس‌پرتی.
                </p>
              </div>

              <div className="mt-6 divide-y divide-gold/30 border-y border-gold/30">
                <div className="flex items-start gap-3.5 py-4">
                  <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-progress" aria-hidden="true" />
                  <div>
                    <h3 className="text-base font-extrabold text-ink">
                      استناد شفاف به شماره صفحه جزوه
                    </h3>
                    <p className="mt-1 text-sm leading-7 text-muted">
                      زیر هر پاراگراف درس‌نامه، سؤال و فلش‌کارت، شماره صفحه دقیق رفرنس درج می‌شود تا مطمئن بخوانید.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 py-4">
                  <Timer className="mt-1 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                  <div>
                    <h3 className="text-base font-extrabold text-ink">
                      مرور فاصله‌دار SM-2 و تصحیح امن سمت سرور
                    </h3>
                    <p className="mt-1 text-sm leading-7 text-muted">
                      برنامه‌ریزی خودکار مرور فلش‌کارت‌ها، یادداشت شخصی برای هر بخش و آزمون‌های استاندارد ۸گانه.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 py-4">
                  <GraduationCap className="mt-1 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                  <div>
                    <h3 className="text-base font-extrabold text-ink">
                      فضای اختصاصی اساتید با کد دعوت رسمی
                    </h3>
                    <p className="mt-1 text-sm leading-7 text-muted">
                      اساتید سؤالات رسمی اضافه می‌کنند و گزارش پیشرفت کلاس را به‌صورت شفاف و قابل چاپ دریافت می‌کنند.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <Link
                  href="/professor/register"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-1 text-sm font-bold text-brand hover:underline"
                >
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  استاد هستید؟ ثبت‌نام با کد دعوت اختصاصی
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: 3D MAJOR RASTER SHOWCASE */}
        <section aria-labelledby="majors-showcase-heading" className="space-y-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <h2 id="majors-showcase-heading" className="text-xl font-extrabold text-ink">
                گروه‌های تحصیلی در دفتر مطالعه
              </h2>
              <p className="mt-1 text-sm text-muted">
                ساختار منظم رشته ← ترم ← درس برای دسترسی سریع به هر سرفصل
              </p>
            </div>
            <Link
              href="/catalog"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1 text-xs font-bold text-brand hover:underline sm:text-sm"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              همه دروس
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {MAJOR_SHOWCASE.map((major) => (
              <Link
                key={major.key}
                href="/catalog"
                className="card-interactive group overflow-hidden rounded-3xl border border-line bg-surface p-3"
              >
                <div className="overflow-hidden rounded-2xl bg-recessed">
                  <img
                    src={major.image}
                    alt={major.title}
                    width={320}
                    height={320}
                    loading="lazy"
                    className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="px-1 pb-1 pt-3">
                  <h3 className="text-sm font-extrabold text-ink sm:text-base">{major.title}</h3>
                  <p className="mt-0.5 text-xs text-muted">{major.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
      <PublicBottomNav />
    </div>
  );
}
