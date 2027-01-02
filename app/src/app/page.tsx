import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Brain,
  GraduationCap,
  Layers,
  ShieldCheck,
  Sparkles,
  Timer,
} from "@/components/AppIcon";
import { createServerSupabase } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import PublicBottomNav from "@/components/PublicBottomNav";
import SiteFooter from "@/components/SiteFooter";
import HeroCinemaMedia from "@/components/HeroCinemaMedia";
import InteractiveHeroPreview from "@/components/InteractiveHeroPreview";
import AccordionSection from "@/components/AccordionSection";

const CATALOG_PILLARS = [
  {
    title: "جزوات محافظت‌شده",
    tag: "۳ نوع جزوه",
    image: "/media/section-notes.webp",
    alt: "بخش جزوات محافظت‌شده استاد، دست‌نویس و خلاصه هوشمند",
    summary:
      "جزوه رسمی استاد، دست‌نویس‌های برگزیده و خلاصه‌های هوشمند با نمایش ایمن روی Canvas و مطالعه آفلاین رمزنگاری‌شده.",
  },
  {
    title: "یادگیری و مرور فعال",
    tag: "فلش‌کارت SM-2",
    image: "/media/section-learn.webp",
    alt: "بخش یادگیری و مرور فعال با فلش‌کارت و آزمون",
    summary:
      "درس‌نامه‌های بخش‌بندی‌شده، سؤالات استاندارد ۸گانه، یادداشت شخصی زیر هر مبحث و زمان‌بندی خودکار مرور.",
  },
  {
    title: "جمع‌بندی شب امتحان",
    tag: "سریع و هدفمند",
    image: "/media/section-exam-night.webp",
    alt: "بخش جمع‌بندی سریع شب امتحان",
    summary:
      "نکات پرتکرار، دام‌های تستی و حالت مرور تایمر‌دار برای آخرین ساعت‌های پیش از آزمون بدون شلوغی اضافی.",
  },
];

const USAGE_STEPS = [
  {
    title: "۱. ساخت حساب و انتخاب رشته",
    subtitle: "شروع سریع دانشجو یا استاد در کمتر از یک دقیقه",
    badge: "گام اول",
    tone: "emerald" as const,
    body: "از دکمه «ساخت حساب دانشجویی» وارد شوید و با ایمیل دانشگاهی یا شخصی ثبت‌نام کنید. پس از ورود، ساختار تمام رشته‌ها، ترم‌ها و دروس را به‌صورت کشویی می‌بینید.",
  },
  {
    title: "۲. فعال‌سازی درس از کاتالوگ کشویی",
    subtitle: "رشته ← ترم ← درس ← سه رکن مطالعه",
    badge: "گام دوم",
    tone: "emerald" as const,
    body: "در صفحه کاتالوگ، درس موردنظرتان را انتخاب و درخواست اشتراک ثبت کنید. پس از تأیید مدیر، جزوات محافظت‌شده، فلش‌کارت‌ها و آزمون‌های آن درس باز می‌شود.",
  },
  {
    title: "۳. مطالعه امن، یادداشت‌برداری و حالت آفلاین",
    subtitle: "همگام با گوشی موبایل و مطالعه در کتابخانه",
    badge: "گام سوم",
    tone: "amber" as const,
    body: "جزوات PDF بدون دانلود خام و به‌صورت محافظت‌شده باز می‌شوند. می‌توانید نسخه آفلاین رمزنگاری‌شده را روی همان دستگاه نگه دارید و کنار هر مبحث یادداشت شخصی بنویسید.",
  },
  {
    title: "۴. ورود اساتید با کد دعوت یک‌بارمصرف",
    subtitle: "مدیریت محتوای علمی و بررسی پیشرفت کلاس",
    badge: "اساتید",
    tone: "neutral" as const,
    body: "اساتید کد دعوت یک‌بارمصرف ۱۲۸-بیتی خود را از مدیر دریافت می‌کنند و از بخش «ثبت‌نام اساتید» وارد می‌شوند تا جزوات، سؤالات رسمی و گزارش پیشرفت دانشجویان را مدیریت کنند.",
  },
];

const ROADMAP_PHASES = [
  {
    title: "فاز فعلی · پلتفرم کامل مطالعه و مدیریت",
    subtitle: "فعال روی نسخه زنده دانشگاه علوم پزشکی قم",
    badge: "در دسترس",
    tone: "emerald" as const,
    defaultOpen: true,
    body: "کاتالوگ کشویی راست‌به‌چپ، جزوات PDF محافظت‌شده با مطالعه آفلاین رمزنگاری‌شده، فلش‌کارت SM-2، جمع‌بندی شب امتحان، پنل اساتید با کد دعوت یک‌بارمصرف و پنل مدیریت آبشاری (دانشجو، استاد، مدیریت سایت).",
  },
  {
    title: "فاز بعدی · دستیار هوش مصنوعی درسی و برنامه‌ریزی",
    subtitle: "پاسخ مستند به سؤالات، خلاصه‌سازی و برنامه مطالعه",
    badge: "در برنامه",
    tone: "amber" as const,
    defaultOpen: false,
    body: "یکپارچه‌سازی هوش مصنوعی اختصاصی روی جزوات هر درس تا دانشجو بتواند سؤال درسی بپرسد، پاسخ دقیق همراه با ارجاع به شماره صفحه دریافت کند، برنامه مطالعه شخصی تا روز امتحان بسازد و مرورهای خود را هوشمندانه تنظیم کند.",
  },
  {
    title: "چشم‌انداز آینده · گزارش تحلیلی پیشرفت برای اساتید",
    subtitle: "همراهی نزدیک استاد و دانشجو در طول ترم",
    badge: "چشم‌انداز",
    tone: "neutral" as const,
    defaultOpen: false,
    body: "داشبورد تحلیلی برای اساتید عضو تا میزان مطالعه، درصد تسلط بر هر فصل، سؤالات چالش‌برانگیز کلاس و روند پیشرفت دانشجویان را به‌صورت شفاف و قابل چاپ ببینند و آموزش را دقیقاً مطابق نیاز واقعی کلاس تنظیم کنند.",
  },
];

export default async function HomePage() {
  let publishedCourseCount = 0;
  let publishedMajorCount = 0;

  try {
    const supabase = await createServerSupabase();
    const [majorsCountRes, coursesCountRes] = await Promise.all([
      supabase
        .from("majors")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      supabase
        .from("courses")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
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
        className="mx-auto max-w-6xl space-y-10 px-4 pb-12 pt-5 sm:space-y-14 sm:pt-8 md:px-6"
      >
        {/* SECTION 1: HERO — CLEAR IDENTITY & VALUE */}
        <section className="animate-fade-up relative overflow-hidden rounded-[1.75rem] border border-line bg-[#0C120F] shadow-xl">
          <div className="relative min-h-[460px] sm:min-h-[500px] lg:min-h-[520px]">
            <HeroCinemaMedia variant="overlay" />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C120F]/95 via-[#0C120F]/68 to-[#0C120F]/25"
            />

            <div className="relative z-10 flex min-h-[460px] flex-col justify-end p-5 sm:min-h-[500px] sm:p-10 lg:min-h-[520px] lg:max-w-2xl">
              <div className="space-y-4">
                <p className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#D9B36A]/50 bg-[#0C120F]/65 px-3 py-1 text-xs font-bold text-[#EDF2EC] backdrop-blur-md">
                  <Layers className="h-3.5 w-3.5 text-[#D9B36A]" aria-hidden="true" />
                  اختصاصی دانشگاه علوم پزشکی قم
                </p>

                <h1 className="text-[2rem] font-extrabold leading-[1.28] tracking-tight text-[#FFFDF7] sm:text-5xl">
                  دفتر مطالعه هوشمند،
                  <span className="mt-1 block text-[#D9B36A]">
                    از جزوه و مرور تا دستیار هوش مصنوعی
                  </span>
                </h1>

                <p className="max-w-xl text-sm leading-[1.9] text-[#EDF2EC]/90 sm:text-base">
                  کاتالوگ یکپارچه دروس دانشگاه علوم پزشکی قم؛ همراه با جزوات محافظت‌شده، فلش‌کارت SM-2، فضای اختصاصی اساتید برای پیگیری پیشرفت کلاس و نقشه راه دستیار هوش مصنوعی مطالعه.
                </p>

                <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:items-center sm:gap-3">
                  <Link
                    href="/catalog"
                    className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl btn-tactile bg-[#FFFDF7] px-6 text-sm font-extrabold text-[#0E3B2E] shadow-md transition-transform active:scale-[0.98] sm:w-auto sm:hover:bg-[#F6F1E7]"
                  >
                    مشاهده کاتالوگ دروس
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/auth/register"
                    className="inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-[#FFFDF7]/35 bg-[#0C120F]/45 px-5 text-sm font-bold text-[#FFFDF7] backdrop-blur-md transition-colors hover:border-[#D9B36A]/70 sm:w-auto"
                  >
                    ساخت حساب دانشجویی
                  </Link>
                  <Link
                    href="/professor/register"
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-2xl px-4 text-sm font-bold text-[#D9B36A] hover:underline sm:w-auto"
                  >
                    <GraduationCap className="h-4 w-4" aria-hidden="true" />
                    ورود و ثبت‌نام اساتید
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
                  {(3).toLocaleString("fa-IR")} رکن
                </p>
                <p className="text-xs text-[#A7B3A8]">جزوه · مرور · آزمون</p>
              </div>
            </div>
          )}
        </section>

        {/* SECTION 2: SITE CATALOG — 3 CORE STUDY PILLARS */}
        <section aria-labelledby="catalog-pillars-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2
                id="catalog-pillars-heading"
                className="text-xl font-extrabold text-ink sm:text-2xl"
              >
                کاتالوگ امکانات دفتر مطالعه
              </h2>
              <p className="mt-1 text-sm text-muted">
                هر درس در سه رکن منظم و خلوت ارائه می‌شود تا روی گوشی و دسکتاپ سریع مرور کنید.
              </p>
            </div>
            <Link
              href="/catalog"
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-brand hover:underline"
            >
              رفتن به فهرست دروس
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {CATALOG_PILLARS.map((pillar) => (
              <article
                key={pillar.title}
                className="glass-surface glass-card-lift group overflow-hidden rounded-3xl transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-recessed">
                  <img
                    src={pillar.image}
                    alt={pillar.alt}
                    loading="lazy"
                    className="media-zoom h-full w-full object-cover"
                  />
                  <span className="absolute right-3 top-3 rounded-full border border-white/50 bg-[#0C120F]/65 px-2.5 py-0.5 text-[11px] font-bold text-[#FFFDF7] backdrop-blur-md">
                    {pillar.tag}
                  </span>
                </div>
                <div className="space-y-2 p-5">
                  <h3 className="text-base font-extrabold text-ink">{pillar.title}</h3>
                  <p className="text-sm leading-7 text-muted">{pillar.summary}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* SECTION 3: FUTURE & ROADMAP (AI TUTOR + PROFESSORS ANALYTICS) */}
        <section
          aria-labelledby="roadmap-heading"
          className="glass-surface overflow-hidden rounded-[1.75rem] p-5 sm:p-8"
        >
          <div className="flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:items-start">
            <div className="space-y-4 lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-xs font-bold text-brand">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                آینده و نقشه راه سایت
              </span>

              <h2
                id="roadmap-heading"
                className="text-xl font-extrabold leading-snug text-ink sm:text-2xl"
              >
                همراهی هوش مصنوعی و اساتید برای یادگیری عمیق‌تر
              </h2>

              <p className="text-sm leading-7 text-muted">
                دفتر مطالعه فقط یک آرشیو جزوه نیست؛ هدف ما ساختن یک اکوسیستم زنده آموزشی است که در آن هوش مصنوعی کنار دانشجو می‌ایستد و اساتید تصویر روشنی از پیشرفت واقعی کلاس دارند.
              </p>

              <div className="grid gap-3 pt-1 sm:grid-cols-2 lg:grid-cols-1">
                <div className="glass-card-lift overflow-hidden rounded-2xl border border-brand/20 bg-surface/75 backdrop-blur-sm">
                  <div className="aspect-[16/9] w-full overflow-hidden bg-recessed">
                    <img
                      src="/media/ai-tutor-future.webp"
                      alt="چشم‌انداز دستیار هوش مصنوعی مطالعه در دانشگاه علوم پزشکی قم"
                      loading="lazy"
                      className="media-zoom h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <p className="flex items-center gap-2 text-sm font-extrabold text-ink">
                      <Brain className="h-4 w-4 text-brand" aria-hidden="true" />
                      دستیار هوش مصنوعی مطالعه
                    </p>
                    <p className="mt-1.5 text-xs leading-6 text-muted">
                      پاسخ به سؤالات درسی با استناد به جزوه، برنامه‌ریزی روزانه تا امتحان، خلاصه‌سازی هوشمند و پیشنهاد مرورهای هدفمند.
                    </p>
                  </div>
                </div>

                <div className="glass-card-lift overflow-hidden rounded-2xl border border-gold/30 bg-surface/75 backdrop-blur-sm">
                  <div className="aspect-[16/9] w-full overflow-hidden bg-recessed">
                    <img
                      src="/media/professor-analytics.webp"
                      alt="گزارش پیشرفت دانشجویان برای اساتید دانشگاه علوم پزشکی قم"
                      loading="lazy"
                      className="media-zoom h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-4">
                    <p className="flex items-center gap-2 text-sm font-extrabold text-ink">
                      <GraduationCap className="h-4 w-4 text-brand" aria-hidden="true" />
                      داشبورد و گزارش پیشرفت اساتید
                    </p>
                    <p className="mt-1.5 text-xs leading-6 text-muted">
                      عضویت رسمی اساتید با کد دعوت یک‌بارمصرف، مشاهده گزارش مطالعه و پیشرفت دانشجویان و شناسایی مباحث نیازمند مرور بیشتر.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 lg:col-span-7">
              {ROADMAP_PHASES.map((phase) => (
                <AccordionSection
                  key={phase.title}
                  title={phase.title}
                  subtitle={phase.subtitle}
                  badge={phase.badge}
                  badgeTone={phase.tone}
                  defaultOpen={phase.defaultOpen}
                >
                  <p className="text-sm leading-7 text-muted">{phase.body}</p>
                </AccordionSection>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: ACTIVE MEDICAL SCIENCES LAUNCH TRACK */}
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
                  گام نخست · دانشگاه علوم پزشکی قم
                </span>
                <span className="inline-flex items-center rounded-full border border-line bg-paper px-3 py-1 text-xs font-bold text-muted">
                  ترم ۳ · ۹ درس تخصصی
                </span>
              </div>

              <h2
                id="launch-track-heading"
                className="text-xl font-extrabold text-ink sm:text-2xl"
              >
                مهندسی بهداشت حرفه‌ای و ایمنی
              </h2>

              <p className="text-sm leading-7 text-muted sm:text-base">
                شروع رسمی پلتفرم از ترم ۳ این رشته است و ساختار ماژولار آن به‌گونه‌ای طراحی شده که سایر رشته‌ها و ترم‌های دانشگاه علوم پزشکی قم به‌تدریج بدون هیچ وقفه‌ای اضافه شوند.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/catalog"
                  className="btn-luxury-primary btn-tactile inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-6 text-sm font-bold"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  ورود به کاتالوگ کشویی دروس
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: LIVE INTERACTIVE PRODUCT PREVIEW */}
        <InteractiveHeroPreview />

        {/* SECTION 6: STEP-BY-STEP USAGE GUIDE (COLLAPSIBLE ACCORDIONS) */}
        <section aria-labelledby="usage-guide-heading" className="space-y-4">
          <div>
            <h2
              id="usage-guide-heading"
              className="text-xl font-extrabold text-ink sm:text-2xl"
            >
              راهنمای گام‌به‌گام استفاده
            </h2>
            <p className="mt-1 text-sm text-muted">
              برای خلوت ماندن صفحه، روی هر گام بزنید تا جزئیات آن باز شود.
            </p>
          </div>

          <div className="space-y-2.5">
            {USAGE_STEPS.map((step, idx) => (
              <AccordionSection
                key={step.title}
                title={step.title}
                subtitle={step.subtitle}
                badge={step.badge}
                badgeTone={step.tone}
                defaultOpen={idx === 0}
              >
                <p className="text-sm leading-7 text-muted">{step.body}</p>
              </AccordionSection>
            ))}
          </div>
        </section>

        {/* SECTION 7: ARCHITECTURAL & SECURITY GUARANTEES */}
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
                  طراحی‌شده برای مطالعه آرام، امن و بدون شلوغی
                </h2>
                <p className="text-sm leading-7 text-muted">
                  مسیر مطالعه از رشته و ترم تا فصل و صفحه دقیق جزوه، با حفاظت کامل از محتوای اساتید.
                </p>
              </div>

              <div className="mt-5 space-y-2.5">
                <AccordionSection
                  title="استناد شفاف به شماره صفحه جزوه"
                  subtitle="مرجع دقیق زیر هر درس‌نامه، سؤال و فلش‌کارت"
                  badge="مستند"
                  badgeTone="emerald"
                  defaultOpen={true}
                >
                  <p className="text-sm leading-7 text-muted">
                    زیر هر پاراگراف درس‌نامه، سؤال و فلش‌کارت، شماره صفحه دقیق رفرنس درج می‌شود تا مطمئن بخوانید و سریع به منبع اصلی برگردید.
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
                  title="فضای اختصاصی و نظارت‌پذیر اساتید"
                  subtitle="ورود امن با کد دعوت یک‌بارمصرف ۱۲۸-بیتی"
                  badge="اساتید"
                  badgeTone="neutral"
                  defaultOpen={false}
                >
                  <p className="text-sm leading-7 text-muted">
                    اساتید پس از دریافت کد دعوت یک‌بارمصرف از مدیر، جزوات و سؤالات رسمی دروس خود را بارگذاری می‌کنند و تمام اقدامات برای حفظ امنیت محتوا به‌صورت خودکار ثبت می‌شود.
                  </p>
                </AccordionSection>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 8: FINAL CLEAN CTA */}
        <section className="glass-surface rounded-[1.75rem] p-6 text-center sm:p-10">
          <div className="mx-auto max-w-2xl space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/25 bg-brand/10 px-3 py-1 text-xs font-bold text-brand">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              شروع رایگان مشاهده ساختار دروس
            </span>
            <h2 className="text-xl font-extrabold text-ink sm:text-2xl">
              آماده‌اید مطالعه این ترم را منظم‌تر شروع کنید؟
            </h2>
            <p className="text-sm leading-7 text-muted">
              همین الان کاتالوگ دروس را ببینید یا اگر از اساتید دانشگاه علوم پزشکی قم هستید، با کد دعوت اختصاصی وارد شوید.
            </p>
            <div className="flex flex-col items-center justify-center gap-2.5 pt-2 sm:flex-row">
              <Link
                href="/catalog"
                className="btn-luxury-primary btn-tactile inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl px-6 text-sm font-bold sm:w-auto"
              >
                <Timer className="h-4 w-4" aria-hidden="true" />
                مشاهده کاتالوگ دروس
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-line bg-surface/80 px-6 text-sm font-bold text-ink hover:border-brand/40 sm:w-auto"
              >
                ساخت حساب دانشجویی
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <PublicBottomNav />
    </div>
  );
}
