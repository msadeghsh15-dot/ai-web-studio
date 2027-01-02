import Link from "next/link";
import { ArrowLeft, BookOpen, GraduationCap, Layers, ShieldCheck, Timer } from "@/components/AppIcon";
import { createServerSupabase } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import PublicBottomNav from "@/components/PublicBottomNav";
import SiteFooter from "@/components/SiteFooter";
import HeroCinemaMedia from "@/components/HeroCinemaMedia";
import InteractiveHeroPreview from "@/components/InteractiveHeroPreview";
import AccordionSection from "@/components/AccordionSection";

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
    <div className="min-h-screen bg-paper text-ink ambient-emerald-mesh">
      <SiteHeader currentPath="/" />

      <main
        id="main-content"
        className="mx-auto max-w-6xl space-y-10 px-4 pb-8 pt-5 sm:space-y-14 sm:pt-8 md:px-6"
      >
        {/* SECTION 1: MOBILE-FIRST ROYAL CINEMA HERO — MEDICAL SCIENCES */}
        <section className="animate-fade-up relative overflow-hidden rounded-[1.75rem] border border-line bg-[#0C120F] shadow-xl">
          <div className="relative min-h-[470px] sm:min-h-[500px] lg:min-h-[520px]">
            <HeroCinemaMedia variant="overlay" />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C120F]/95 via-[#0C120F]/65 to-[#0C120F]/25"
            />

            <div className="relative z-10 flex min-h-[470px] flex-col justify-end p-5 sm:min-h-[500px] sm:p-10 lg:min-h-[520px] lg:max-w-2xl">
              <div className="space-y-4">
                <p className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#D9B36A]/50 bg-[#0C120F]/65 px-3 py-1 text-xs font-bold text-[#EDF2EC] backdrop-blur-sm">
                  <Layers className="h-3.5 w-3.5 text-[#D9B36A]" aria-hidden="true" />
                  اختصاصی دانشگاه علوم پزشکی قم
                </p>

                <h1 className="text-[2.125rem] font-extrabold leading-[1.25] tracking-tight text-[#FFFDF7] sm:text-5xl">
                  دفتر مطالعه دانشگاه علوم پزشکی قم،
                  <span className="mt-1 block text-[#D9B36A]">دقیق، آرام و موبایل‌محور</span>
                </h1>

                <p className="max-w-xl text-base leading-[1.9] text-[#EDF2EC]/90">
                  شروع با رشته مهندسی بهداشت حرفه‌ای و ایمنی (ترم ۳ · ۹ درس)؛ همراه با پنل‌های کشویی سریع، فلش‌کارت SM-2 و آزمون مستند به جزوه.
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
                  {(9).toLocaleString("fa-IR")} درس
                </p>
                <p className="text-xs text-[#A7B3A8]">هدف ترم ۳</p>
              </div>
            </div>
          )}
        </section>

        {/* SECTION 2: ACTIVE MEDICAL SCIENCES LAUNCH TRACK (OHSE TERM 3) */}
        <section
          aria-labelledby="launch-track-heading"
          className="animate-fade-up stagger-1 glass-surface overflow-hidden rounded-[1.75rem]"
        >
          <div className="grid items-center gap-6 p-5 sm:p-8 lg:grid-cols-12">
            <div className="overflow-hidden rounded-3xl border border-line bg-recessed lg:col-span-4">
              <img
                src="/media/majors/medical.webp"
                alt="رشته مهندسی بهداشت حرفه‌ای و ایمنی دانشگاه علوم پزشکی قم"
                width={400}
                height={400}
                loading="lazy"
                className="aspect-[16/10] w-full object-cover lg:aspect-square"
              />
            </div>

            <div className="space-y-4 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-gold/50 bg-recessed px-3 py-1 text-xs font-bold text-brand">
                  گام نخست · دانشگاه علوم پزشکی
                </span>
                <span className="inline-flex items-center rounded-full border border-line bg-paper px-3 py-1 text-xs font-bold text-muted">
                  ترم ۳ · ۹ درس تخصصی
                </span>
              </div>

              <h2 id="launch-track-heading" className="text-xl font-extrabold text-ink sm:text-2xl">
                مهندسی بهداشت حرفه‌ای و ایمنی
              </h2>

              <p className="text-sm leading-7 text-muted sm:text-base">
                چیدمان کاتالوگ و محیط مطالعه به‌صورت اختصاصی با پنل‌های کشویی (منوی کشویی کناری، آکاردئون ترم و شیت جزئیات درس از پایین) طراحی شده تا مرور ۹ درس ترم ۳ روی گوشی موبایل با یک دست سریع و بی‌دردسر باشد.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/catalog"
                  className="btn-luxury-primary inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-6 text-sm font-bold"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  ورود به کاتالوگ کشویی دروس
                </Link>
                <Link
                  href="/professor/register"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl px-3 text-sm font-bold text-brand hover:underline"
                >
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  ثبت‌نام اساتید با کد دعوت
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: LIVE INTERACTIVE PRODUCT PREVIEW */}
        <InteractiveHeroPreview />

        {/* SECTION 4: EDITORIAL ARCHITECTURAL GUARANTEES */}
        <section
          aria-labelledby="editorial-craft-heading"
          className="animate-fade-up stagger-2 glass-surface overflow-hidden rounded-[1.75rem]"
        >
          <div className="grid items-stretch lg:grid-cols-12">
            <div className="relative bg-recessed lg:col-span-5">
              <img
                src="/media/feature-card.webp"
                alt="نمای کتابخانه آرام و مرور دقیق جزوه‌های علوم پزشکی"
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
                  طراحی‌شده برای مطالعه عمیق شب امتحان؛ بدون شلوغی
                </h2>
                <p className="text-sm leading-7 text-muted">
                  مسیر مطالعه از رشته و ترم تا فصل و صفحه دقیق جزوه، با تمرکز بر سرعت دسترسی روی موبایل.
                </p>
              </div>

              <div className="mt-6 space-y-2.5">
                <AccordionSection
                  title="استناد شفاف به شماره صفحه جزوه"
                  subtitle="مرجع دقیق زیر هر درس‌نامه، سؤال و فلش‌کارت"
                  badge="مستند"
                  badgeTone="emerald"
                  defaultOpen={true}
                >
                  <p className="text-sm leading-7 text-muted">
                    زیر هر پاراگراف درس‌نامه، سؤال و فلش‌کارت، شماره صفحه دقیق رفرنس درج می‌شود تا مطمئن بخوانید و در زمان امتحان سریع به منبع اصلی برگردید.
                  </p>
                </AccordionSection>

                <AccordionSection
                  title="جزوات PDF محافظت‌شده با مطالعه آفلاین رمزنگاری‌شده"
                  subtitle="نمایش روی Canvas همراه با واترمارک پویا و ضد دانلود"
                  badge="امن"
                  badgeTone="amber"
                  defaultOpen={false}
                >
                  <p className="text-sm leading-7 text-muted">
                    تمامی جزوات استاد، دست‌نویس و خلاصه‌های هوشمند فقط داخل مرورگر به‌صورت محافظت‌شده نمایش داده می‌شوند و نسخه آفلاین آن با کلید AES-GCM رمزنگاری می‌گردد.
                  </p>
                </AccordionSection>

                <AccordionSection
                  title="مرور فاصله‌دار SM-2 و تصحیح امن سمت سرور"
                  subtitle="فلش‌کارت هوشمند و آزمون‌های استاندارد ۸گانه"
                  badge="هوشمند"
                  badgeTone="emerald"
                  defaultOpen={false}
                >
                  <p className="text-sm leading-7 text-muted">
                    برنامه‌ریزی خودکار مرور فلش‌کارت‌ها، یادداشت شخصی برای هر بخش و جمع‌بندی شب امتحان در یک ساختار کشویی خلوت و موبایل‌محور.
                  </p>
                </AccordionSection>

                <AccordionSection
                  title="فضای اختصاصی اساتید علوم پزشکی"
                  subtitle="ورود امن با کد دعوت یک‌بارمصرف ۱۲۸-بیتی"
                  badge="اساتید"
                  badgeTone="neutral"
                  defaultOpen={false}
                >
                  <p className="text-sm leading-7 text-muted">
                    اساتید پس از دریافت کد دعوت یک‌بارمصرف از مدیر، جزوات و سؤالات رسمی دروس خود را بارگذاری می‌کنند و تمام اقدامات برای نظارت مدیر ثبت می‌شود.
                  </p>
                </AccordionSection>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <PublicBottomNav />
    </div>
  );
}
