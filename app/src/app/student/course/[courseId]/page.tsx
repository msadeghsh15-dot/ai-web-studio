import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import StudentBottomNav from "@/components/StudentBottomNav";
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

  if (!user) {
    redirect(`/auth/login?next=/student/course/${courseId}`);
  }

  const { data: course } = await supabase
    .from("courses")
    .select("id, title")
    .eq("id", courseId)
    .eq("status", "published")
    .maybeSingle();

  if (!course) {
    notFound();
  }

  // Safe active enrollment lookup on course_enrollments (limit 1 ordered by latest expiry)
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

  const enrollment = enrollmentRows?.[0] ?? null;
  const hasActiveSubscription = Boolean(enrollment);

  if (hasActiveSubscription) {
    const { error: visitErr } = await supabase.rpc("log_course_visit", {
      p_course_id: courseId,
    });
    if (visitErr) {
      console.error("[student/course] log_course_visit error:", visitErr.code);
    }
  }

  const [chaptersRes, sectionsRes, questionsRes, flashcardsRes, examNightRes, reviewsRes, shadowRes] =
    await Promise.all([
      supabase
        .from("chapters")
        .select("id, title, preview_summary")
        .eq("course_id", courseId)
        .eq("status", "published")
        .order("sort_order")
        .limit(50),
      hasActiveSubscription
        ? supabase
            .from("study_sections")
            .select("id, chapter_id, section_type, title, content_md, source_ref, is_uncertain")
            .eq("course_id", courseId)
            .eq("status", "published")
            .order("sort_order")
            .limit(100)
        : Promise.resolve({ data: [] }),
      hasActiveSubscription
        ? supabase
            .from("question_prompts")
            .select("id, chapter_id, q_type, prompt, prompt_payload, source_ref, is_uncertain")
            .eq("course_id", courseId)
            .eq("status", "published")
            .limit(100)
        : Promise.resolve({ data: [] }),
      hasActiveSubscription
        ? supabase
            .from("flashcards")
            .select("id, chapter_id, front_text, back_text, is_bidirectional, source_ref")
            .eq("course_id", courseId)
            .eq("status", "published")
            .limit(100)
        : Promise.resolve({ data: [] }),
      hasActiveSubscription
        ? supabase
            .from("exam_night_items")
            .select("id, kind, content_md, source_ref")
            .eq("course_id", courseId)
            .eq("status", "published")
            .limit(100)
        : Promise.resolve({ data: [] }),
      hasActiveSubscription
        ? supabase
            .from("flashcard_reviews")
            .select("flashcard_id, ease_factor, interval_days, repetitions, next_review_at")
            .eq("user_id", user.id)
        : Promise.resolve({ data: [] }),
      hasActiveSubscription
        ? supabase.rpc("get_shadow_benchmark", { p_course_id: courseId })
        : Promise.resolve({ data: null }),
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

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 pb-24 pt-8">
      <header className="rounded-3xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-extrabold">{course.title}</h1>
        <p className="mt-1 text-xs text-muted">
          {hasActiveSubscription
            ? `اشتراک فعال تا ${new Date(enrollment!.expires_at).toLocaleDateString("fa-IR")}`
            : "پیش‌نمایش قفل‌شده — برای باز شدن دسترسی، از کاتالوگ درخواست فعال‌سازی ثبت کن"}
        </p>
      </header>

      <Suspense fallback={<div className="p-6 text-sm text-muted">در حال بارگذاری محیط مطالعه...</div>}>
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
          examNightItems={examNightRes.data ?? []}
          shadowBenchmark={shadowBenchmark}
        />
      </Suspense>

      <Suspense fallback={null}>
        <StudentBottomNav courseId={course.id} />
      </Suspense>
    </main>
  );
}
