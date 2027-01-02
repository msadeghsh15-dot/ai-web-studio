import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookMarked,
  FileText,
  Flame,
  GraduationCap,
  Lock,
  LogIn,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from "lucide-react";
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

  // Fetch public semester & major names for breadcrumb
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
  if (user) {
    const nowIso = new Date().toISOString();
    const { data: enrollmentRows } = await supabase
      .from("course_enrollments")
      .select("id, expires_at")
      .eq("user_id", user.id)
      .eq("course_id", courseId)
      .is("revoked_at", null)
      .lte("starts_at", nowIso)
      .gt("expires_at", nowIso)
      .order("expires_at", { ascending: false })
      .limit(1);

    enrollment = enrollmentRows?.[0] ?? null;
  }

  const hasActiveSubscription = Boolean(enrollment);

  if (user && hasActiveSubscription) {
    const { error: visitErr } = await supabase.rpc("log_course_visit", {
      p_course_id: courseId,
    });
    if (visitErr) {
      console.error("[student/course] log_course_visit error:", visitErr.code);
    }
  }

  // Only query protected study tables when authenticated AND actively enrolled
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
      badge: "۳ نوع جزوه",
      description:
        "جزوه استاد، جزوه دست‌نویس دانشجو و جزوه هوشمند AI؛ همراه با مطالعه آفلاین امن درون‌سایتی بدون امکان دانلود خام یا اشتراک‌گذاری.",
      cta: "ورود به بخش جزوات",
      icon: FileText,
      accentClass: "text-brand",
    },
    {
      href: `/student/course/${course.id}/learn`,
      title: "مرور و یادگیری",
      badge: "یادگیری عمیق",
      description:
        "درس‌نامه فصل‌به‌فصل، فلش‌کارت مرور فاصله‌دار SM-2، تمرین‌های ۸گانه و نقشه تسلط هر فصل.",
      cta: "ورود به مرور و یادگیری",
      icon: BookMarked,
      accentClass: "text-progress",
    },
    {
      href: `/student/course/${course.id}/exam-night`,
      title: "شب امتحان",
      badge: "مرور سریع",
      description:
        "خلاصه‌های طلایی، نکات پرتکرار امتحانی، دام‌های تستی و تایمر تمرکز ۵، ۱۵ و ۲۵ دقیقه‌ای برای شب امتحان.",
      cta: "ورود به شب امتحان",
      icon: Flame,
      accentClass: "text-amber",
    },
  ];

  return (
    <div className="min-h-screen bg-paper text-ink">
      <SiteHeader rightSlot={user ? <LogoutButton /> : undefined} />

      <main id="main-content" className="mx-auto max-w-5xl space-y-6 px-4 pb-28 pt-6 md:px-6">
        {/* Course Hub Hero Header */}
        <header className="luxury-panel rounded-[1.75rem] p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-bold text-muted">
                دانشگاه علوم پزشکی قم
                {major ? ` · ${major.title}` : ""}
                {semester ? ` · ${semester.title}` : ""}
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                {course.title}
              </h1>
              {course.instructor_name && (
                <p className="inline-flex items-center gap-1.5 rounded-full border border-gold/45 bg-recessed px-3 py-1 text-xs font-bold text-brand">
                  <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                  {course.instructor_name}
                </p>
              )}
            </div>

            <div className="flex flex-col items-start gap-1 sm:items-end">
              {hasActiveSubscription ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-progress/15 px-3 py-1 text-xs font-bold text-progress">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  اشتراک فعال تا {new Date(enrollment!.expires_at).toLocaleDateString("fa-IR")}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/45 bg-recessed px-3 py-1 text-xs font-bold text-muted">
                  <Lock className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                  {user ? "در انتظار فعال‌سازی اشتراک" : "نمای معرفی درس"}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* 3 Dedicated Course Pillars — Click any section to open its full dedicated page */}
        <section aria-labelledby="course-sections-heading" className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 id="course-sections-heading" className="text-lg font-extrabold text-ink">
              بخش‌های مطالعه این درس
            </h2>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-brand">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              هر بخش صفحه مستقل دارد
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {courseSections.map((sec, idx) => {
              const Icon = sec.icon;
              return (
                <Link
                  key={sec.href}
                  href={sec.href}
                  className={`luxury-card-soft card-interactive cascade-press animate-fade-up stagger-${idx + 1} group flex flex-col justify-between gap-5 rounded-[1.75rem] p-5 hover:border-brand/50`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-gold/45 bg-recessed ${sec.accentClass}`}
                      >
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </span>
                      <span className="rounded-full border border-line bg-recessed px-2.5 py-0.5 text-[11px] font-bold text-muted">
                        {sec.badge}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <h3 className="text-lg font-extrabold text-ink">{sec.title}</h3>
                      <p className="text-xs leading-6 text-muted">{sec.description}</p>
                    </div>
                  </div>

                  <span className="btn-luxury-primary inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-xs font-extrabold">
                    {sec.cta}
                    <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Guest Auth CTA OR Authenticated Study Studio */}
        {!user ? (
          <section className="luxury-panel flex flex-col items-center gap-4 rounded-[1.75rem] p-6 text-center sm:p-8">
            <h2 className="text-base font-extrabold text-ink">
              برای ورود به جزوات حفاظت‌شده و ذخیره پیشرفت مطالعه وارد شوید
            </h2>
            <p className="max-w-lg text-xs leading-7 text-muted">
              پس از ورود با حساب دانشجویی و فعال‌سازی درس، به هر سه بخش جزوات (استاد، دست‌نویس، AI)، مرور و یادگیری و شب امتحان دسترسی کامل دارید.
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
