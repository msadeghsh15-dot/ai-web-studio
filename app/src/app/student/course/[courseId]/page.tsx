import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, GraduationCap, Lock, LogIn, ShieldCheck, UserPlus } from "@/components/AppIcon";
import { createServerSupabase } from "@/lib/supabase/server";
import SiteHeader from "@/components/SiteHeader";
import StudentBottomNav from "@/components/StudentBottomNav";
import PublicBottomNav from "@/components/PublicBottomNav";
import LogoutButton from "@/components/LogoutButton";
import CourseStudyClient from "./CourseStudyClient";

export default async function StudentCoursePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: course } = await supabase
    .from("courses")
    .select("id, title, instructor_name, semester_id")
    .eq("id", courseId)
    .eq("status", "published")
    .maybeSingle();

  if (!course) {
    notFound();
  }

  const { data: semester } = await supabase
    .from("semesters")
    .select("id, title, term_number, major_id")
    .eq("id", course.semester_id)
    .maybeSingle();

  const { data: major } = semester
    ? await supabase
        .from("majors")
        .select("id, title")
        .eq("id", semester.major_id)
        .maybeSingle()
    : { data: null };

  let enrollment: { id: string; expires_at: string } | null = null;
  let isAdminUser = false;
  if (user) {
    const nowIso = new Date().toISOString();
    const [{ data: enrollmentRows }, { data: roleRow }] = await Promise.all([
      supabase
        .from("course_enrollments")
        .select("id, expires_at")
        .eq("user_id", user.id)
        .eq("course_id", courseId)
        .is("revoked_at", null)
        .lte("starts_at", nowIso)
        .gt("expires_at", nowIso)
        .order("expires_at", { ascending: false })
        .limit(1),
      supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle(),
    ]);

    enrollment = enrollmentRows?.[0] ?? null;
    isAdminUser = roleRow?.role === "admin";
  }

  const hasActiveSubscription = Boolean(enrollment) || isAdminUser;

  if (user && hasActiveSubscription) {
    const { error: visitErr } = await supabase.rpc("log_course_visit", {
      p_course_id: courseId,
    });
    if (visitErr) {
      console.error("[student/course] log_course_visit error:", visitErr.code);
    }
  }

  const [
    chaptersRes,
    sectionsRes,
    questionsRes,
    flashcardsRes,
    examNightRes,
    reviewsRes,
    shadowRes,
    notesRes,
    userCardsRes,
  ] = await Promise.all([
    supabase
      .from("chapters")
      .select("id, title, preview_summary")
      .eq("course_id", courseId)
      .eq("status", "published")
      .order("sort_order")
      .limit(50),
    user && hasActiveSubscription
      ? supabase
          .from("study_sections")
          .select("id, chapter_id, section_type, title, content_md, source_ref, is_uncertain")
          .eq("course_id", courseId)
          .eq("status", "published")
          .order("sort_order")
          .limit(100)
      : Promise.resolve({ data: [] }),
    user && hasActiveSubscription
      ? supabase
          .from("question_prompts")
          .select("id, chapter_id, q_type, prompt, prompt_payload, source_ref, is_uncertain")
          .eq("course_id", courseId)
          .eq("status", "published")
          .limit(100)
      : Promise.resolve({ data: [] }),
    user && hasActiveSubscription
      ? supabase
          .from("flashcards")
          .select("id, chapter_id, front_text, back_text, is_bidirectional, source_ref")
          .eq("course_id", courseId)
          .eq("status", "published")
          .limit(100)
      : Promise.resolve({ data: [] }),
    user && hasActiveSubscription
      ? supabase
          .from("exam_night_items")
          .select("id, kind, content_md, source_ref")
          .eq("course_id", courseId)
          .eq("status", "published")
          .limit(100)
      : Promise.resolve({ data: [] }),
    user && hasActiveSubscription
      ? supabase
          .from("flashcard_reviews")
          .select("flashcard_id, ease_factor, interval_days, repetitions, next_review_at")
          .eq("user_id", user.id)
      : Promise.resolve({ data: [] }),
    user && hasActiveSubscription
      ? supabase.rpc("get_shadow_benchmark", { p_course_id: courseId })
      : Promise.resolve({ data: null }),
    user && hasActiveSubscription
      ? supabase.from("user_notes").select("section_id, note_md").eq("user_id", user.id)
      : Promise.resolve({ data: [] }),
    user && hasActiveSubscription
      ? supabase
          .from("user_flashcards")
          .select("id, front_text, back_text, submitted_for_official")
          .eq("user_id", user.id)
          .eq("course_id", courseId)
          .order("created_at", { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [] }),
  ]);

  const shadowBenchmark = (shadowRes.data ?? {
    attempt_count: 0,
    avg_score_percent: 0,
    top_score_percent: 0,
  }) as {
    attempt_count: number;
    avg_score_percent: number;
    top_score_percent: number;
  };

  const courseSections = [
    {
      href: `/student/course/${course.id}/notes`,
      title: "جزوات",
      subtitle: "استاد · دست‌نویس دانشجو · جزوه AI",
      description:
        "مطالعه محافظت‌شده هر سه نوع جزوه با واترمارک پویا و ذخیره آفلاین امن درون‌سایتی بدون امکان دانلود خام.",
      cta: "ورود به بخش جزوات",
      image: "/media/section-notes.webp",
      imageAlt: "دفترچه جزوه پزشکی و قلم برنجی روی میز کتابخانه",
    },
    {
      href: `/student/course/${course.id}/learn`,
      title: "مرور و یادگیری",
      subtitle: "درس‌نامه · فلش‌کارت SM-2 · تمرین ۸گانه",
      description:
        "یادگیری عمیق فصل‌به‌فصل با مرور فاصله‌دار هوشمند، تمرین تعاملی و نقشه تسلط هر مبحث.",
      cta: "ورود به مرور و یادگیری",
      image: "/media/section-learn.webp",
      imageAlt: "فلش‌کارت‌های مطالعه و دفتر چرمی سبز روی میز چوبی",
    },
    {
      href: `/student/course/${course.id}/exam-night`,
      title: "شب امتحان",
      subtitle: "خلاصه طلایی · دام‌های تستی · تایمر تمرکز",
      description:
        "مرور سریع نکات پرتکرار امتحانی و دام‌های رایج با تایمر ۵، ۱۵ و ۲۵ دقیقه‌ای در فضای تمرکز شب امتحان.",
      cta: "ورود به شب امتحان",
      image: "/media/section-exam-night.webp",
      imageAlt: "چراغ مطالعه کهربایی و میز مطالعه آرام شب امتحان",
    },
  ];

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader rightSlot={user ? <LogoutButton /> : undefined} />

      <main id="main-content" className="mx-auto max-w-5xl space-y-8 px-4 pb-28 pt-5 md:px-6">
        {/* Photographic Editorial Course Header */}
        <header className="animate-fade-up relative overflow-hidden rounded-[2rem] border border-gold/45 bg-[#0C120F] shadow-xl">
          <div className="relative min-h-[210px] sm:min-h-[240px]">
            <img
              src="/media/qums-banner.webp"
              alt="دانشگاه علوم پزشکی قم"
              width={800}
              height={450}
              className="absolute inset-0 h-full w-full object-cover opacity-55"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0C120F] via-[#0C120F]/75 to-[#0C120F]/35"
            />

            <div className="relative z-10 flex min-h-[210px] flex-col justify-end p-5 sm:min-h-[240px] sm:p-8">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-[#EDF2EC]/80">
                    دانشگاه علوم پزشکی قم
                    {major ? ` · ${major.title}` : ""}
                    {semester ? ` · ${semester.title}` : ""}
                  </p>
                  <h1 className="text-2xl font-extrabold tracking-tight text-[#FFFDF7] sm:text-4xl">
                    {course.title}
                  </h1>
                  {course.instructor_name && (
                    <p className="inline-flex items-center gap-1.5 rounded-full border border-[#D9B36A]/55 bg-[#0C120F]/70 px-3.5 py-1 text-xs font-bold text-[#D9B36A] backdrop-blur-sm">
                      <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                      {course.instructor_name}
                    </p>
                  )}
                </div>

                <div>
                  {hasActiveSubscription ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/45 bg-[#0E3B2E]/85 px-3.5 py-1.5 text-xs font-bold text-[#EDF2EC] backdrop-blur-sm">
                      <ShieldCheck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                      اشتراک فعال تا {new Date(enrollment!.expires_at).toLocaleDateString("fa-IR")}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D9B36A]/50 bg-[#0C120F]/75 px-3.5 py-1.5 text-xs font-bold text-[#EDF2EC] backdrop-blur-sm">
                      <Lock className="h-3.5 w-3.5 text-[#D9B36A]" aria-hidden="true" />
                      {user ? "نیازمند اشتراک فعال" : "ورود برای فعال‌سازی اشتراک"}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* 3 Full-Bleed Photographic Course Pillar Cards */}
        <section aria-labelledby="course-sections-heading" className="space-y-4">
          <div className="flex items-baseline justify-between gap-2 px-1">
            <h2 id="course-sections-heading" className="text-xl font-extrabold text-ink">
              بخش‌های مطالعه درس
            </h2>
            <span className="text-xs font-bold text-muted">
              برای ورود به فضای اختصاصی هر بخش انتخاب کنید
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {courseSections.map((sec, idx) => (
              <Link
                key={sec.href}
                href={sec.href}
                className={`luxury-card-soft card-interactive cascade-press animate-fade-up stagger-${idx + 1} group flex flex-col overflow-hidden rounded-[1.75rem]`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0C120F]">
                  <img
                    src={sec.image}
                    alt={sec.imageAlt}
                    width={800}
                    height={450}
                    className="media-zoom h-full w-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0C120F]/90 via-[#0C120F]/20 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <h3 className="text-xl font-extrabold text-[#FFFDF7]">{sec.title}</h3>
                    <p className="mt-0.5 text-[11px] font-bold text-[#D9B36A]">{sec.subtitle}</p>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <p className="text-xs leading-7 text-muted">{sec.description}</p>
                  <span className="btn-luxury-primary inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-xs font-extrabold">
                    {sec.cta}
                    <ArrowLeft className="cascade-chevron h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Guest Auth CTA OR Authenticated Study Studio */}
        {!user ? (
          <section className="luxury-panel flex flex-col items-center gap-4 rounded-[1.75rem] p-6 text-center sm:p-8">
            <h2 className="text-base font-extrabold text-ink">
              برای باز شدن قفل جزوات، مرور و شب امتحان وارد حساب دانشجویی شوید
            </h2>
            <p className="max-w-lg text-xs leading-7 text-muted">
              پس از ورود و فعال‌سازی اشتراک این درس، دسترسی کامل به هر سه بخش با ذخیره آفلاین امن و پیگیری پیشرفت مطالعه برای شما فعال می‌شود.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href={`/auth/login?next=/student/course/${course.id}`}
                className="btn-luxury-primary inline-flex min-h-[46px] items-center gap-2 rounded-2xl px-5 text-xs font-bold"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                ورود دانشجو
              </Link>
              <Link
                href="/auth/register"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl border border-line bg-recessed px-5 text-xs font-bold text-ink hover:border-brand/45"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                ساخت حساب دانشجویی
              </Link>
            </div>
          </section>
        ) : (
          <Suspense
            fallback={<div className="p-6 text-sm text-muted">در حال بارگذاری محیط مطالعه...</div>}
          >
            <CourseStudyClient
              courseId={course.id}
              courseTitle={course.title}
              hasActiveSubscription={hasActiveSubscription}
              expiresAt={enrollment?.expires_at ?? null}
              chapters={chaptersRes.data ?? []}
              sections={sectionsRes.data ?? []}
              questions={questionsRes.data ?? []}
              flashcards={flashcardsRes.data ?? []}
              flashcardReviews={reviewsRes.data ?? []}
              userNotes={notesRes.data ?? []}
              userFlashcards={userCardsRes.data ?? []}
              examNightItems={examNightRes.data ?? []}
              shadowBenchmark={shadowBenchmark}
            />
          </Suspense>
        )}
      </main>

      {user ? (
        <Suspense fallback={null}>
          <StudentBottomNav courseId={course.id} />
        </Suspense>
      ) : (
        <PublicBottomNav />
      )}
    </div>
  );
}
